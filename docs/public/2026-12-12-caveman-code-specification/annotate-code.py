#!/usr/bin/env python3

import html
import re
import sys
from pathlib import Path


KEYWORDS = {
    "as",
    "catch",
    "dir",
    "do",
    "each",
    "else",
    "exit",
    "fail",
    "file",
    "fix",
    "for",
    "from",
    "give",
    "in",
    "match",
    "mkdir",
    "next",
    "no",
    "not",
    "or",
    "read",
    "return",
    "say",
    "skip",
    "then",
    "try",
    "use",
    "while",
    "write",
    "yes",
}

STRING_COMMANDS = {"fail", "say"}
LITERALS = {
    "false",
    "nil",
    "none",
    "no",
    "true",
    "yes",
}

CODE_BLOCK = re.compile(r"<pre><code>(.*?)</code></pre>", re.DOTALL)
QUOTED_STRING = re.compile(r'(["\'])(?:\\.|(?!\1).)*\1')
WORD = re.compile(r"\b[A-Za-z_][A-Za-z0-9_-]*\b|[-+]?(?:\d+\.\d*|\d*\.\d+|\d+)")
TAGS = {
    "comment": "em",
    "keyword": "strong",
    "literal": "strong",
    "string": "em",
}


def mark(kind, text):
    tag = TAGS[kind]
    return f'<{tag} class="token-{kind}">{html.escape(text)}</{tag}>'


def annotate_plain(text):
    output = []
    position = 0

    for match in WORD.finditer(text):
        output.append(html.escape(text[position:match.start()]))
        token = match.group()

        if token in KEYWORDS:
            output.append(mark("keyword", token))
        elif token in LITERALS or token[0].isdigit() or token[0] in "+-":
            output.append(mark("literal", token))
        else:
            output.append(html.escape(token))

        position = match.end()

    output.append(html.escape(text[position:]))
    return "".join(output)


def split_comment(line):
    quote = None
    escaped = False

    for index, character in enumerate(line):
        if escaped:
            escaped = False
            continue
        if character == "\\" and quote:
            escaped = True
            continue
        if character in {'"', "'"}:
            quote = None if quote == character else character if quote is None else quote
            continue
        if quote is None and line[index:index + 2] == "//":
            if index == 0 or line[index - 1].isspace():
                return line[:index], line[index:]

    return line, ""


def annotate_fragment(text):
    output = []
    position = 0

    for match in QUOTED_STRING.finditer(text):
        output.append(annotate_plain(text[position:match.start()]))
        output.append(mark("string", match.group()))
        position = match.end()

    output.append(annotate_plain(text[position:]))
    return "".join(output)


def is_bare_string(text):
    if len(text.split()) < 2:
        return False

    return not re.search(r"\s(?:[+*/%=<>-]|==|!=|>=|<=|=>)\s", text)


def annotate_line(line):
    code, comment = split_comment(line)
    command = re.match(r"^(\s*)([A-Za-z_][A-Za-z0-9_-]*)(\s+)(.*)$", code)

    if (
        command
        and command.group(2) in STRING_COMMANDS
        and (command.group(4).startswith(('"', "'")) or is_bare_string(command.group(4)))
    ):
        output = (
            html.escape(command.group(1))
            + mark("keyword", command.group(2))
            + html.escape(command.group(3))
            + mark("string", command.group(4))
        )
    else:
        output = annotate_fragment(code)

    if comment:
        output += mark("comment", comment)

    return output


def annotate_block(match):
    source = html.unescape(match.group(1))
    if 'class="token-' in source:
        return match.group(0)

    annotated = "\n".join(annotate_line(line) for line in source.split("\n"))
    return f"<pre><code>{annotated}</code></pre>"


def main():
    if len(sys.argv) != 2:
        raise SystemExit("usage: annotate-code.py <index.html>")

    path = Path(sys.argv[1])
    document = path.read_text()
    document = CODE_BLOCK.sub(annotate_block, document)
    path.write_text(document)


if __name__ == "__main__":
    main()
