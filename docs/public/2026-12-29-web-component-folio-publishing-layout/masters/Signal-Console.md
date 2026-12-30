# Signal Console

*Technical design for a local communication workspace*

Signal Console brings selected conversations, meetings, incidents and operational data into one workspace. It reads from local SQLite stores, uses MCP to reach remote services and keeps personal decisions separate from source content.

This is a proposed design for the rebuild. The examples follow one Teams message from a scheduled read through an edit, a reminder and a verified reply. The final two sections contain a runnable SQLite exercise.

## A00 How the system fits together

At 09:12 Alex posts in the Release chat, "Can you check the rollback plan before the three o'clock review?" I want to see the latest wording next to the meeting, add a reminder and come back at two. Reopening the same question ten times should cost zero additional remote calls.

**Collect.** A worker calls a source on a schedule and commits the results to its own SQLite file. **Read.** The application service joins those records with my notes and rules, then builds the view.

**Act.** A star goes straight to the personal database. A subscription change goes to the collector. A reply goes through the collector to the remote service and comes back through the same path as incoming data.

```mermaid
flowchart TD
    M["Work IQ MCP"] -->|Source page| C["WorkIQ collector"]
    C -->|Commit| S["workiq.sqlite"]
    S -->|Read| V["Application service"]
    P["app.sqlite"] -->|Attributes| V
    V -->|Personal edits| P
    V -->|Compose| U["Workspace"]
    U -->|Command via application service| C
    C -->|Fetch or act| M
```

Teams owns the conversation. The collector owns the local copy and its check time. I own the reminder. The application can show them together even when they update at different times.

## B00 One collector per integration

Start with a single desktop process containing the application service and a collector host. Each collector has a scheduler, a source adapter and a queue that serializes writes to its file. An MCP server or CLI can run separately. Opening a channel creates a subscription inside the worker.

WorkIQ handles selected Teams chats and channels, calendar occurrences and optional mail. They share a connection and a request budget. IcM needs a separate worker for incidents outside that connection. Azure Data Explorer (ADX) runs multiple saved queries. The Azure CLI adapter runs named, validated checks under the selected account and subscription.

```mermaid
flowchart TD
    subgraph Host["Collector host"]
        W["WorkIQ worker"]
        I["IcM worker"]
        D["ADX worker"]
        Z["Azure CLI worker"]
    end
    W --> WS["workiq.sqlite"]
    I --> IS["icm.sqlite"]
    D --> DS["adx.sqlite"]
    Z --> ZS["azure-cli.sqlite"]
    WS --> V["Application service"]
    IS --> V
    DS --> V
    ZS --> V
    V <-->|Personal state| P["app.sqlite"]
    V --> U["Workspace"]
```

| Owner | File | Example subscription |
|---|---|---|
| WorkIQ | workiq.sqlite | Release chat and the next 24 hours of meetings |
| IcM | icm.sqlite | Incidents assigned to the release team |
| Azure Data Explorer | adx.sqlite | Error counts by deployment over 15 minutes |
| Azure CLI | azure-cli.sqlite | Resource state for the selected subscription |
| Application | app.sqlite | Personal rules, read flags, reminders and cursors |

Use a separate directory per signed-in profile. Each owner migrates its database before accepting work. The application opens source stores read-only through versioned views. For a schema mismatch, disable the affected source and explain why. Other views remain available.

One process simplifies scheduling and shutdown. A crash still stops every worker. Commit each batch, set request timeouts and move a worker to another process only if observed failures justify the cost.

## C00 What MCP needs to provide

Use the Model Context Protocol (MCP) as the integration boundary. The adapter owns sign-in, tool discovery, request shaping and error translation. The [server and provider](https://learn.microsoft.com/en-us/microsoft-365/copilot/extensibility/work-iq/mcp/overview) enforce access. Keep credentials out of subscription rows. Never treat text returned by a tool as a command.

At connection time, inspect the tools and their input schemas. For the [Work IQ entity model](https://learn.microsoft.com/en-us/microsoft-365/copilot/extensibility/work-iq/mcp/entity-model), inspect available paths and operations. One documented read is `fetch` on `/me/chats/{id}/messages`. Check channel reads, replies, lookup by ID, pagination and deletion evidence separately. Repeat discovery after an account or policy change.

```ts
type Coverage = "complete" | "partial" | "gap"

type Page<T> = {
  items: T[]
  nextPage?: string
  delta?: string
  coverage: Coverage
  checkedAt: string
}

type SendResult =
  | { kind: "accepted", id?: string }
  | { kind: "rejected", reason: string }
  | { kind: "unknown" }

interface Adapter<T> {
  read(feed: string, token?: string):
    Promise<Page<T>>
  get?(key: string): Promise<T>
  send?(approvedId: string):
    Promise<SendResult>
}
```

The interface is local TypeScript. The adapter resolves an approved ID to an immutable request. Its feed definition supplies the account, scope and token kind. A complete page set covers only the declared scope.

If a connector returns prose without stable record IDs, show a labeled search result or a link. Do not turn that answer into synchronized messages. If send or verification is missing, offer Open in Teams. The reply example assumes both operations are available.

## D00 What lives in each database

Call the intermediate file a **local source store**. Message bodies are cached observations. Subscriptions, progress and unsettled actions need durable storage. A cache cleanup removes eligible payloads without clearing the whole file.

WorkIQ keeps all Teams messages in one typed table. A row holds an item key, conversation, sender, body, created and edited times, source version if available, and an optional parent reference. Channel identities include team and channel IDs. Meetings use their own occurrence table. A common reference lets rules and notes target either kind.

| Logical table | Key | Important values |
|---|---|---|
| subscriptions | feed_id | Scope, mode, interval, generation, enabled |
| config | singleton | Desired and applied revisions, last error |
| progress | feed_id | Resume token, window, coverage, last success |
| messages | item_key | Body, version, sender, deletion marker |
| changes | seq | Feed, item key, operation, local revision |
| attempts | attempt_id | Intent, state, provider ID, verification time |
| annotations | item_key | Read flag, seen version, star, personal note |
| reminders | reminder_id | Item key, due time, status, schedule version |
| cursors | store + feed | Store epoch and processed sequence |
| rules | rule_id | Conditions, priority, notification policy |

Use a unique item key and indexes on conversation plus sent time, feed plus change sequence, and reminder status plus due time. Persist UTC instants and retain the meeting's time zone for display and recurrence.

The first six tables belong to the collector. The last four belong to the application. The link across files is a logical key. Missing source rows are a normal state that the reader must handle.

## E00 Changing a subscription while jobs run

At 09:18 I choose Follow for Release Ops. The picker resolves team and channel IDs. A rename can change the label without changing the subscription. The application routes the command to WorkIQ with expected configuration revision 16.

The writer checks the expected revision inside a transaction, saves the subscription and advances the desired revision to 17. A mismatch returns the current configuration for review. Only after commit does it signal the scheduler. The database holds the durable request. The event simply reduces delay.

```mermaid
sequenceDiagram
    participant U as Sources
    participant C as WorkIQ collector
    participant D as workiq.sqlite
    U->>C: Follow Release Ops at revision 16
    C->>D: Save subscription and desired revision 17
    D-->>U: Saved 17, running 16
    C->>C: Replace scheduled jobs
    C->>D: Record applied revision 17
    D-->>U: Following, first check pending
    C->>D: Commit first page and coverage
    D-->>U: Show results and check time
```

The scheduler reads the latest scope, installs its jobs and records the applied revision. It checks for differences periodically and rebuilds the schedule on startup even if the two numbers match. On failure it preserves the error and retries with backoff.

Each job carries the feed's generation. Unfollowing or changing scope increments that generation. Before writing, the collector checks that the feed is enabled and still has the same generation. A late page from the old scope is discarded. An empty successful read and a failed first check produce different statuses.

## F00 Streams, snapshots and request budgets

At 09:22 WorkIQ reads Release. For a stream, follow page tokens until the current scan ends. Save the next page token with its rows. Promote a new incremental token only when the scan completes. If a token expires, restart from a safe boundary and merge duplicates.

When only recent results are available, overlap successive reads. A gap can still occur if a burst exceeds the page size. Label the result "Recent messages only" and record uncertain coverage. Avoid advancing a timestamp past ties or interpreting a missing message as deleted.

Calendar uses a bounded snapshot. Freeze the next 24 hours at the start of the scan. Stage occurrences by run ID and stable occurrence key. Publish the window after all pages succeed. A failed second page leaves the last complete window visible with its age. A meeting moved outside the window has left this view.

```mermaid
flowchart TD
    J["WorkIQ scheduler"] --> S["Release chat"]
    J --> W["Calendar window"]
    S --> F["Merge by provider ID"]
    F --> C["Save progress or coverage gap"]
    W --> R["Stage occurrences for one run"]
    R --> B["Publish only a complete window"]
    C --> D["workiq.sqlite"]
    B --> D
```

For example, a serial worker taking 4 seconds per call needs 40 seconds for ten single-page feeds. A 30-second refresh promise would fail before retries. Reserve capacity for meetings and verification, spread out due jobs and honor provider retry delays. Show overdue feeds even if other checks succeed.

## G00 Committing an incoming page

Fetch outside the write transaction. Normalize identities, validate the payload and keep one outstanding page per feed. Independent feeds can fetch concurrently. The writer uses a short [SQLite transaction](https://www.sqlite.org/lang_transaction.html) for each accepted page.

```mermaid
flowchart TD
    F["Fetch and validate outside SQLite"] --> B["Begin write transaction"]
    B --> G{"Generation and token match?"}
    G -->|No| R["Roll back and discard"]
    G -->|Yes| U["Merge changed items"]
    U --> L["Append one change per mutation"]
    L --> P["Save progress and coverage"]
    P --> C["Commit and signal readers"]
```

Inside the transaction, compare the feed generation and the expected input token with current values. If either changed, discard the result. Otherwise merge the rows, append changes for actual mutations, and update progress together. A valid empty page may move the checkpoint without adding a change.

Suppose message 73 arrives at revision 3. The writer commits it with change 842 and checkpoint T1. If the process stops before commit, the next run starts from T0. If it stops after commit but before signaling, the application can find 842 in the log.

Treat revision numbers in this example as ordered test data. Real provider tags may be opaque. Use equality to detect repeats and a documented ordering to resolve conflicts. If a stale response could overwrite a newer edit and order is unknown, retain the current row and request an authoritative read.

## H00 Three independent kinds of progress

The device can collect a message and put it on screen before I read it. Each stage has a different owner and a different recovery rule.

**Collector checkpoint.** WorkIQ saves T1 for the Release feed. This answers how far we got with the source. Only the collector can move it.

**Application cursor.** The reader starts at 841. In one local read snapshot it loads the store epoch, log retention boundary and the next ordered batch for this feed. It processes change 842. In one application transaction it records any durable effects and saves 842. Closing the app before that commit replays the batch. Give each effect a unique key so replay is harmless.

**Personal read state.** At 09:35 I open message 73 and mark revision 3 read. Marking it unread again changes my annotation. It leaves T1 and 842 alone and sends no Teams receipt.

```mermaid
flowchart TD
    A["Collector saves message 73 and T1"] --> B["Append change 842 in same commit"]
    B --> C["Application processes changes after 841"]
    C --> D["Save effects and cursor 842"]
    D --> E["Message remains unread"]
    E -->|User opens message| F["Save read flag and seen revision 3"]
```

If the store epoch changes or the cursor predates retained history, read the current rows and latest sequence in one [SQLite snapshot](https://www.sqlite.org/isolation.html). Rebuild the view from those rows and resume after that sequence. On every restart, reload visible rows even when the cursor is current. The cursor cannot recreate an in-memory screen.

## I00 Joining a message with personal state

I star Alex's question, add "Check rollback plan against the last deployment" and set a reminder for 14:00. The application saves the note, flag and reminder in one transaction in `app.sqlite`. This edit needs no collector or remote call.

The shared key includes provider, tenant, account, item type, container and provider ID. Encode the components as a canonical tuple. The example shortens them for display. A local GUID works only if the same mapping survives a rebuild. Display names, message text and row numbers all make poor identities.

| workiq.sqlite | app.sqlite |
|---|---|
| Release chat, message 73 | Same item reference |
| Alex and the message body | Starred, read at revision 3 |
| Source revision 3 | Reminder due at 14:00 |
| Local change 842 | Note about the last deployment |

```mermaid
flowchart TD
    A["Source row by item key"] --> C["Application service"]
    B["Annotation by the same key"] --> C
    C --> D["Current text with star and note"]
    C --> E["Reminder even when source is missing"]
```

For a conversation, read a page of messages, batch-load annotations for its keys and merge them in memory. For Due now, start from reminders and look up source rows by key. This keeps the reminder visible when the source is offline or its cached body is gone.

Each file has its own snapshot. Refresh a changed row when a new sequence arrives. The interface reports per-source check times instead of claiming that every store reflects one instant.

## J00 Building the view at 14:00

At 13:40 Alex adds "for the database migration" to the question. WorkIQ updates message 73 to revision 4 and appends change 843. The personal row still says I read revision 3. The console shows "Edited since you read it" alongside the same reminder.

A collection filter decides which channels consume requests. A display rule decides which local items deserve attention. I can highlight database changes immediately without fetching the channel again. Linking a release ID to an incident and an ADX query brings their latest observations into this view.

```mermaid
flowchart TD
    S["Source stores"] --> V["Application service"]
    A["Notes, reminders and rules"] --> V
    V --> R["Reading wall"]
    V --> N["Due now"]
    V --> G["Meeting agenda"]
    V --> P["Interruption policy"]
    P -->|Allowed and timely| W["Desktop notification"]
    P -->|Focus is on| Q["Keep it visible quietly"]
```

At 14:00 the local reminder becomes due even if every connector is offline. Show the current question, my note and the time left before the 15:00 review. If Focus is active, keep the item visible quietly. On wake or resume, reevaluate overdue reminders and suppress expired notices.

Use a unique notification key per reminder, schedule version and delivery channel. A reschedule changes the version. Record a delivery claim before invoking the desktop notifier. A crash can lose that popup, so Due now remains the reliable place to find outstanding work.

## K00 Sending and verifying a reply

At 14:18 I write, "The application can roll back. The database migration needs a separate recovery step." The preview shows the account, audience, conversation, parent message if supported, and exact text. If the tool can only start a new post, label that operation explicitly.

The application assigns one attempt ID to this confirmation. The worker stores a frozen intent and its status before contacting the provider. Repeated clicks with that ID return the existing attempt. A change to the target, audience or text requires a fresh review.

```mermaid
sequenceDiagram
    participant U as Application
    participant C as Worker
    participant M as MCP
    participant D as Store
    U->>C: Confirm immutable intent
    C->>D: Save prepared attempt
    C->>M: Recheck identity and audience
    M-->>C: Return current evidence
    C->>D: Claim dispatch once
    C->>M: Send approved text once
    M-->>C: Return message ID
    C->>D: Save accepted ID
    C->>M: Fetch by ID
    M-->>C: Return message
    C->>D: Commit item, change and receipt
    D-->>U: Read verified result
```

Recheck account and destination. Only the caller that atomically changes prepared to dispatching may submit the request. Disable transparent send retries. Persist the returned ID, then fetch the message and compare its ID, destination, sender, parent and normalized text against the approved intent.

If everything matches, merge the new reply under its own ID, say 91, and mark the attempt verified in the same transaction. Emit a change only if the row changed. Leave the scheduled feed checkpoint alone. "Sent and verified" means the message was observed in that chat. Alex may still be offline.

## L00 Recovering an uncertain send

The connection drops between the provider accepting a request and the console saving the answer. The same symptom occurs when the request never arrives. A local attempt ID prevents two local dispatchers from claiming the same work. It cannot establish what happened remotely.

```mermaid
flowchart TD
    A["Read persisted attempt"] --> B{"Dispatch possible?"}
    B -->|Never claimed| C["Review before sending"]
    B -->|Yes| D{"Provider ID saved?"}
    D -->|No| E["Delivery unverified"]
    E --> F["Inspect remote evidence or open chat"]
    D -->|Yes| G["Fetch and check identity"]
    G -->|Mismatch or missing| E
    G -->|Match| H["Commit verified row and receipt"]
    H -->|Save failed| I["Retry local work only"]
    H -->|Saved| J["Show verified"]
```

On restart, a prepared attempt can safely return to review. A dispatching attempt without a receipt is ambiguous even if the process might have stopped before the network call. Display "Delivery unverified". Look for a durable provider correlation or let me open the chat. Matching words and timestamps alone are insufficient.

With a saved provider ID, repeat the lookup with bounded delays. If the result remains unavailable or differs, keep the attempt unresolved. A definitive rejection can be shown as failed. A timeout alone never authorizes an automatic resend.

If verification succeeded and the local save failed, retry the local transaction. After a restart, repeat the lookup using the saved ID if needed. Clear retained request text once policy and reconciliation permit. Keep enough status to prevent a second dispatch.

## M00 Expiry, deletion and lost access

The next morning, message 73 might be outside the latest page. That only describes the page. Deleting a cached message requires stronger evidence or an explicit local retention decision.

```mermaid
flowchart TD
    A["Message 73 unavailable"] --> B["Outside page"]
    A --> C["Local expiry"]
    A --> D["Confirmed deletion"]
    A --> E["Access revoked"]
    B --> F["Keep last permitted observation"]
    C --> G["Keep reference without body"]
    D --> H["Purge body and record tombstone"]
    E --> I["Hide protected data and purge per policy"]
```

For a confirmed deletion, clear the body and append a deletion event in the same transaction. Keep a minimal marker, called a tombstone, while stale responses can still arrive and policy allows it. Reject older observations. If version order is uncertain, require a fresh authorized lookup before restoring content.

For revoked access, stop rendering protected records, search hits and pending previews immediately on detection. Cancel jobs for that scope and purge restricted data under the applicable policy. Expired offline access should hide data until renewed. Local storage cannot detect a remote revocation instantly while disconnected.

My note can remain where policy allows. I change it to "Write down the database recovery steps" and move the reminder to Friday. That action needs only the application database. If the original is gone, show "Source unavailable" beside my own work.

## N00 One message across both databases

Read this trace from top to bottom. The numbers are illustrative. WorkIQ starts at sequence 841, and the application has processed through 841. The example omits unrelated changes. Each line describes the state after the indicated operation, before any later background work.

| Local time | Operation | workiq.sqlite | app.sqlite and view |
|---|---|---|---|
| 09:12 | Alex posts in Teams | No observation yet | Last successful check shown |
| 09:18 | Follow Release Ops | Desired 17, applied 16 | Saved, waiting for scheduler |
| 09:19 | Apply subscription | Applied 17 | First check pending |
| 09:22 | Read Release chat | Item 73 v3, T1, seq 842 | Cursor 841, still unread |
| 09:23 | Process local batch | No write | Cursor 842, still unread |
| 09:35 | Star and annotate | No write | Seen v3, reminder at 14:00 |
| 13:40 | Collect Alex's edit | Item 73 v4, T2, seq 843 | Seen v3, cursor 842 |
| 13:41 | Refresh local view | No write | Cursor 843, edited since read |
| 14:00 | Reminder becomes due | No write | One due item, Focus suppresses popup |
| 14:18 | Verify my reply | Item 91, seq 844, T2 | Verified after local commit |
| 14:20 | Poll sees reply again | T3, seq remains 844 | Cursor 844 after processing |
| Next day | Reschedule my note | No write | Reminder now due Friday |

Release Ops is a channel. Release is a separate chat. The subscription change affects the worker's schedule and never grants permission to post to either destination.

## O00 What to build and how to test it

Start with a read-only WorkIQ adapter and one Release chat. Record the capabilities returned by the actual connection. If it cannot return stable message identities, stop that integration at search and links. Prove the local read path with fixtures before depending on provider behavior.

Add app-owned annotations and reminders next. Then exercise live configuration and the calendar window. Enable sending only after the adapter can enforce the reviewed destination, avoid implicit retries and recover an ambiguous outcome. Add IcM, ADX and Azure CLI behind the same ownership rules once the first worker survives these tests.

| Test | Expected observation |
|---|---|
| Reopen the chat ten times | Zero remote calls caused by navigation |
| Replay the same page | One row, one original change, no extra notice |
| Stop after writing rows but before commit | Rows, log and checkpoint roll back together |
| Lose the configuration event | Reconciliation installs the saved revision |
| Unfollow during a fetch | Late page fails the generation check |
| Fail calendar page two | Last complete window remains visible |
| Trim the log beyond the cursor | Rebuild a snapshot, retain personal flags |
| Drop the send response | One dispatch, delivery remains unverified |
| Lose access to a chat | Suppress cached text and queued previews |

Record per-feed last attempt, last success, coverage, next retry, request count and duration. Track writer queue age, configuration lag, oldest unprocessed change and unresolved sends. Use opaque IDs in diagnostics. A green process indicator alone says little about a calendar that has been stale for two hours.

## P00 SQLite exercise, setup

Run this block and the next section's block in order in one fresh in-memory SQLite connection. The main database represents WorkIQ. A second in-memory database named personal represents the application. The attachment is a test convenience. The real application uses separate owner connections.

```sql
ATTACH DATABASE ':memory:' AS personal;
CREATE TABLE messages (
  k TEXT PRIMARY KEY NOT NULL,
  v INTEGER NOT NULL,
  body TEXT NOT NULL
);
CREATE TABLE changes (
  seq INTEGER PRIMARY KEY AUTOINCREMENT,
  k TEXT NOT NULL, v INTEGER NOT NULL
);
CREATE TABLE progress (
  feed TEXT PRIMARY KEY, token TEXT NOT NULL
);
CREATE TABLE personal.notes (
  k TEXT PRIMARY KEY,
  seen INTEGER, due TEXT, note TEXT
);
CREATE TRIGGER arrived AFTER INSERT ON messages
BEGIN
  INSERT INTO changes(k,v) VALUES (NEW.k,NEW.v);
END;
CREATE TRIGGER edited AFTER UPDATE ON messages
WHEN NEW.v > OLD.v
BEGIN
  INSERT INTO changes(k,v) VALUES (NEW.k,NEW.v);
END;
BEGIN IMMEDIATE;
INSERT INTO messages VALUES
  ('chat19/73',3,'Check rollback');
INSERT INTO progress VALUES ('release','T1');
COMMIT;
INSERT INTO personal.notes VALUES
  ('chat19/73',3,'14:00','Check deployment');
```

The exercise shortens a single account's item key to chat and message IDs. It assumes numeric versions and uses a local clock label for readability. Triggers append a log entry for an insertion or a newer revision. The message commit produces sequence 1. The personal note is written separately.

The exercise isolates the merge rule. Production code also needs the feed generation, expected checkpoint, account scope, tombstones and access checks described above. The SQL does not call an MCP server.

## Q00 SQLite exercise, replay and rollback

An explicit rollback models the loss of an uncommitted edit and its checkpoint. The next transaction repeats version 3, accepts version 4 and receives a stale copy of version 3. The [conditional upsert](https://www.sqlite.org/lang_upsert.html) allows only a higher test revision to replace the row.

```sql
BEGIN IMMEDIATE;
UPDATE messages SET v=4, body='Temporary'
WHERE k='chat19/73';
UPDATE progress SET token='T2'
WHERE feed='release';
ROLLBACK;
SELECT v, token, (SELECT count(*) FROM changes)
FROM messages CROSS JOIN progress;

BEGIN IMMEDIATE;
INSERT INTO messages(k,v,body) VALUES
  ('chat19/73',3,'Check rollback'),
  ('chat19/73',4,'Check migration rollback'),
  ('chat19/73',3,'Check rollback')
ON CONFLICT(k) DO UPDATE SET
  v=excluded.v, body=excluded.body
WHERE excluded.v > messages.v;
UPDATE progress SET token='T2'
WHERE feed='release';
COMMIT;

SELECT m.v, n.seen, n.due, m.body,
       m.v > n.seen AS edited
FROM personal.notes AS n
LEFT JOIN messages AS m ON m.k=n.k;
SELECT token, (SELECT count(*) FROM changes)
FROM progress WHERE feed='release';
```

The first query returns version 3, T1 and one change. The rollback removed the temporary edit and its trigger entry. The joined row then returns version 4, seen version 3, 14:00, "Check migration rollback" and edited flag 1. The final query returns T2 and two changes.

Run this second block again. The initial query now sees version 4, T2 and two changes. The final count stays at two. The same reminder still points to the updated message.
