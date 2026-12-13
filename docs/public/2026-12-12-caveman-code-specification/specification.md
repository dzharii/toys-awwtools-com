# **Caveman Code**

*Less talk. More code.*

## **AB00. Introduction**

Caveman Code is a general-purpose, compiled programming language designed for simplicity, readability, and syntactic efficiency. It combines familiar programming concepts with a minimal notation inspired by the caveman style of concise technical communication.

The language is intended for both human developers and AI coding agents. Its primary objective is to express computational logic with the minimum amount of syntactic overhead while preserving semantic precision, predictable behavior, and maintainability.

Conventional programming languages require developers to express information that can often be inferred from context. Assignment operators, quotation marks, parentheses, commas, and other delimiters frequently serve structural purposes rather than contribute to the meaning of a program.

Caveman Code makes these elements optional wherever the compiler can determine their intended meaning from grammatical context, known identifiers, function signatures, and type information.

For example, a conventional JavaScript program:

```
const path = "config.json";

if (!fileExists(path)) {
    console.log("Config missing");
    process.exit(1);
}

const config = readFile(path);
```

The equivalent Caveman Code program:

```
fix path config.json

file path ?
    no:
        say Config missing
        exit 1

config read path
```

The language favors procedural and functional programming. Data and behavior remain separate. Functions operate on values, collections, and structures rather than being attached to objects through methods or class hierarchies.

Caveman Code is designed to support scripting, automation, command-line applications, data processing, system utilities, and general-purpose software development. Programs can be executed directly or compiled into standalone native executables.

## **AC00. Motivation**

### **Syntactic efficiency**

Source code should primarily describe what a program does rather than satisfy unnecessary syntactic conventions.

Consider variable declarations:

```
name Bob
age 30
hungry yes
```

Each statement expresses a direct relationship between a variable and its value. An explicit assignment operator would provide no additional semantic information.

The same principle applies to function calls:

```
result add 2 3
```

The compiler already knows the function signature, expected arguments, and return type. Parentheses and argument separators are unnecessary when the expression can be resolved unambiguously.

### **Readability**

Caveman Code favors short, direct expressions that resemble concise technical instructions.

```
file path ?
    no: exit 1
```

The statement communicates its purpose without requiring an explicit conditional keyword, a negation operator, or surrounding parentheses.

More complex operations follow the same principle.

```
each item in food:
    say item
```

The language retains conventional mathematical notation and familiar programming concepts wherever they provide clarity.

### **AI-native development**

Large language models consume and generate source code as sequences of tokens. Repeated syntactic structures contribute to context consumption, generation costs, and the amount of code an agent must process.

Caveman Code is designed to reduce avoidable syntactic overhead in AI-assisted development workflows.

```
do add a b => a + b

result add 2 3
say result
```

Compact source code can potentially improve context utilization, reduce generation overhead, and simplify communication between developers and coding agents.

Token efficiency is a design objective rather than a guaranteed property of every expression. Actual token savings depend on the tokenizer, source code, and underlying language model.

The language does not sacrifice deterministic compilation or semantic precision to achieve compression.

### **Predictability**

Optional syntax must not introduce unpredictable behavior. Caveman Code is a formally defined programming language, not a natural-language programming interface.

The compiler resolves expressions according to defined grammatical and semantic rules. Where context is insufficient, the developer provides explicit delimiters or type annotations.

```
message Hello world
message "Hello world"
```

The first statement creates a list of two strings. The second creates one string.

Conciseness is preferred. Ambiguity is not.

## **A02. Hello World**

Use `say` to write text to standard output.

```
say Hello world
```

Quotation marks are optional.

```
say Hello world
say "Hello world"
```

Both produce the same output.

Variables can be passed directly.

```
name Bob
say name
```

String interpolation embeds values into text.

```
name Bob
say Hello {name}
```

Output:

```
Hello Bob
```

Statements terminate at the end of a line. Semicolons are not required.

## **B01. Variables**

Declare a variable by specifying its name followed by its value.

```
name Bob
age 30
alive yes
```

No assignment operator is required.

Constants are declared using `fix`.

```
fix pi 3.14159
fix name Bob
```

Variables are mutable by default. Constants cannot be reassigned.

```
age 30
age 40

say age // 40
```

Standalone arithmetic operations on mutable variables implicitly update their values.

```
age 30
age + 1

say age // 31
```

The following operations are supported:

```
age + 1
age - 1
age * 2
age / 2
age % 10
age ** 2
```

Arithmetic inside another expression does not modify the variable.

```
age 30

say age + 1 // 31
say age     // 30
```

The first assignment to an undeclared identifier creates a local variable. Subsequent assignments update it.

## **C01. Booleans**

Boolean values are represented by `yes` and `no`.

```
hungry yes
tired no
```

The absence of a value is represented by `nil`.

```
food nil
```

Boolean values are distinct from numbers and strings. The language does not perform implicit conversion between these types.

## **D02. Questions**

Conditional execution uses the question operator `?`.

```
age >= 18 ?
    say Adult
```

The indented block executes when the condition evaluates to `yes`.

Explicit branches can handle both outcomes.

```
age >= 18 ?
    yes: say Adult
    no: say Child
```

Branches can contain multiple statements.

```
hungry ?
    yes:
        say Need food
        hunt
    no:
        say Me full
        sleep
```

A conditional expression must evaluate to a boolean. Caveman Code does not support implicit truthiness.

## **E02. Guards**

A question can specify only the outcome requiring action.

```
file path ?
    no: exit 1
```

If the file exists, execution continues. Otherwise, the program terminates.

```
path config.json

file path ?
    no:
        say File missing
        exit 1

config read path
```

The condition can also be negated.

```
not file path ?
    say File missing
    exit 1
```

Neither the `yes` nor the `no` branch is mandatory. An unspecified branch performs no operation.

## **F01. Comparisons**

Comparison operators follow conventional mathematical and programming notation.

```
a == b
a != b
a > b
a < b
a >= b
a <= b
```

Equality is strict. No implicit type conversion.

```
5 == 5       // yes
5 == "5"     // no
```

Combine questions with words.

```
hungry and tired ?
    say Bad day

hungry or thirsty ?
    findSupplies

not alive ?
    exit 1
```

## **G02. Arithmetic**

Caveman Code supports conventional arithmetic operators.

```
a 10
b 3

say a + b    // 13
say a - b    // 7
say a * b    // 30
say a / b    // 3.333...
say a % b    // 1
say a ** b   // 1000
```

Standard operator precedence applies. Parentheses override the default evaluation order.

```
say 2 + 3 * 4    // 14
say (2 + 3) * 4  // 20
```

Division by zero produces a runtime error.

## **H01. Types**

Caveman Code supports a small set of fundamental types.

| Type    | Description             | Example       |
| ------- | ----------------------- | ------------- |
| `int`   | Integer                 | `42`          |
| `num`   | Floating-point number   | `3.14`        |
| `str`   | Unicode string          | `Hello`       |
| `bool`  | Boolean                 | `yes`         |
| `list`  | Ordered collection      | `[1 2 3]`     |
| `map`   | Key-value collection    | `{name: Bob}` |
| `bytes` | Binary data             |               |
| `nil`   | Absence of value        | `nil`         |
| `any`   | Dynamically typed value | Any value     |

Compiler infers types where possible.

```
age 30
name Bob
```

Want explicit types?

```
age: int 30
name: str Bob
```

Want to store a number as text?

```
number 42
text "42"
```

Or tell the compiler what you want.

```
text: str 42
```

Want JavaScript-style dynamic typing?

```
value: any 10
value Ten
```

Inferred and explicitly declared types remain fixed after declaration, except for `any`.

## **I02. Functions**

Functions are declared using the `do` keyword.

```
do greet name:
    say Hello {name}

greet Bob
```

The function name is followed by its parameters. Parentheses and parameter separators are optional.

Use `give` to return a value.

```
do add a b:
    give a + b

result add 2 3
say result // 5
```

Single-expression functions use arrow notation.

```
do add a b => a + b
do square x => x * x
do adult age => age >= 18
```

Parameters and return values can have explicit type annotations.

```
do add a:int b:int : int
    give a + b
```

Functions without parameters require only their name.

```
do greet:
    say Hello world

greet
```

Conventional function declaration syntax is also supported.

```
do add(a, b):
    give a + b

result add(2, 3)
```

All these calls are equivalent:

```
add 2 3
add 2, 3
add(2 3)
add(2, 3)
```

Functions without a returned value give `nil`.

Functions are independent of the values they operate on. Caveman Code does not attach functions to data structures as methods.

```
do greet person:
    say Hello {person name}

person {name: Bob}

greet person
```

This approach keeps data representation and behavior separate.

## **J01. Repetition**

Use `repeat` to execute a block a specified number of times.

```
repeat 5:
    say Me strong
```

Want an index?

```
repeat 5 as i:
    say i
```

Output:

```
0
1
2
3
4
```

Want to repeat while something is true?

```
wood 10

while wood > 0:
    burnWood
    wood - 1
```

Want to repeat forever?

```
repeat:
    hunt
    eat
    sleep
```

Want to stop? Use `stop`.

Want to skip an iteration? Use `skip`.

```
repeat 100 as i:
    i == 10 ?
        stop

    i % 2 == 0 ?
        skip

    say i
```

## **K02. Lists**

Lists are ordered collections of values. A sequence of space-separated values can be used to initialize a list.

```
food meat fish berries
numbers 1 2 3 4 5
```

Square brackets, commas, and quotation marks are optional where the intended structure is unambiguous.

The following declarations are equivalent:

```
food meat fish berries
food meat, fish, berries
food [meat fish berries]
food ["meat", "fish", "berries"]
```

An element is accessed by specifying the list followed by its index.

```
say food 0  // meat
say food -1 // berries
```

Conventional indexing notation is also supported.

```
say food[0]
say food 0
```

Lists start at zero. Negative indexes count backwards from the end of the list.

### **List operations**

List operations are implemented as standard library functions that receive the list as an argument.

Append an element:

```
push food apple
```

Remove and return the last element:

```
item pop food
```

Insert an element at a specific position:

```
insert food 1 banana
```

Remove an element at a specific position:

```
remove food 0
```

Reverse a list in place:

```
reverse food
```

Sort a list in place:

```
sort food
```

Determine its size:

```
say size food
```

Optional function-call delimiters remain supported.

```
push food apple
push(food apple)
push(food, apple)
push(food, "apple")
```

All four statements perform the same operation.

### **Iteration**

Iterate over each element:

```
each item in food:
    say item
```

Include the element index:

```
each item i in food:
    say {i}: {item}
```

Check whether an element exists:

```
meat in food ?
    say Good food
```

### **Empty and single-element lists**

An empty list requires brackets or an explicit list type.

```
food []
food: list []
```

A single-element list requires brackets or an explicit list type to distinguish it from a scalar value.

```
food [meat]
food: list meat
```

## **L00. Ranges**

Caveman counts from here to there.

```
each i in 1..5:
    say i
```

Output:

```
1
2
3
4
5
```

Don't want the last number?

```
each i in 1..<5:
    say i
```

Want to go backwards?

```
each i in 5..1:
    say i
```

Want bigger steps?

```
each i in 0..10 step 2:
    say i
```

## **M02. Maps**

Maps are collections of named values. Unlike objects in object-oriented languages, maps contain data and have no associated methods or inheritance hierarchy.

```
person {
    name: Bob
    age: 30
    hungry: yes
}
```

Maps can also be declared on a single line.

```
person {name: Bob age: 30 hungry: yes}
```

Commas are optional.

```
person {name: Bob, age: 30, hungry: yes}
```

### **Property access**

A property is accessed by specifying the map followed by its key.

```
say person name
say person age
```

Dot notation is optional.

```
say person.name
say person name
```

Both expressions access the same property.

### **Property modification**

Assign a new property value.

```
person hungry no
person age 40
```

Update a numeric property.

```
person age + 1
```

Conventional dot notation is also supported.

```
person.hungry no
person.age + 1
```

### **Map operations**

Map operations are implemented as independent functions.

```
keysList keys person
valuesList values person

say size person
```

Check whether a key exists:

```
"name" in person ?
    say person name
```

Remove a key:

```
remove person hungry
```

Iterate over keys and values:

```
each key value in person:
    say {key}: {value}
```

Maps support dynamically defined keys and heterogeneous values. Property access represents data access, not method dispatch.

## **N02. Strings**

Strings represent immutable Unicode text. Quotation marks are optional when a value can be unambiguously interpreted as text.

```
name Bob
say Hello world
```

### **String interpolation**

Values can be embedded directly into text using braces.

```
name Bob
say Hello {name}
```

Interpolation also supports expressions.

```
a 2
b 3

say Result: {a + b}
```

### **Multiword strings**

An explicit string type allows multiple words to be interpreted as a single value.

```
message: str Hello world
```

Alternatively, quotation marks can be used.

```
message "Hello world"
```

Without an expected string type or quotation marks, multiple values form a list.

```
message "Hello world" // string
message Hello world   // list
```

### **Literal text**

Known identifiers are resolved as variables or other declared symbols. Quotation marks explicitly request literal text.

```
name Bob

say name   // Bob
say "name" // name
```

Quotation marks also distinguish strings from numbers and boolean values.

```
value 42    // int
value "42"  // str

answer yes   // bool
answer "yes" // str
```

### **Multiline strings**

Triple quotation marks delimit multiline text.

```
story """
Me wake.
Me hunt.
Me eat.
Me sleep.
"""
```

### **Indexing and slicing**

Individual characters can be accessed by index.

```
word Caveman

say word 0     // C
say word[0]    // C
say word[0:4]  // Cave
say size word  // 7
```

Slice endpoints are exclusive.

### **String operations**

String operations are implemented as independent functions.

```
message Hello

say upper message
say lower message
```

Additional operations:

```
text trim "  Hello  "
parts split text ","
result join parts "-"
result replace text Hello Goodbye
```

Since strings are immutable, transformation functions return new strings rather than modify existing values.

## **O02. Matching**

The question operator also supports value matching. This provides a concise alternative to conventional `switch` statements and pattern-matching constructs.

```
animal bear

animal ?
    bear: run
    deer: hunt
    dog: pet
    else: watch
```

Matching works with numeric values.

```
status 404

status ?
    200: say Good
    404: say Gone
    500: say Broken
    else: say Unknown
```

Branches can contain multiple statements.

```
status ?
    200:
        say Request successful
        process response
    404:
        say Resource missing
        exit 1
    else:
        say Unexpected response
```

The first matching branch executes. There is no implicit fallthrough.

The `else` branch is optional.

## **P02. Pipes**

The pipe operator `|>` passes the result of one expression into another function.

```
hello |> upper |> say
```

Output:

```
HELLO
```

Pipelines can span multiple lines.

```
"  hello world  "
    |> trim
    |> upper
    |> say
```

Pipelines support functions with additional arguments.

```
numbers
    |> filter x => x > 5
    |> map x => x * 2
    |> sum
    |> say
```

The preceding value becomes the first argument of the next function.

```
value |> process a b
```

Equivalent to:

```
process value a b
```

For example:

```
numbers 1 2 3 4 5

numbers
    |> filter x => x > 2
    |> map x => x * 10
    |> sum
    |> say
```

Output:

```
120
```

Pipelines provide function composition without requiring object-oriented method chaining or attaching behavior to data structures.

## **Q02. Files**

The standard library provides functions for filesystem operations. These functions use the same calling conventions as user-defined functions.

### **File existence**

```
file food.txt ?
    yes: say Food exists
    no: say No food
```

### **Directory existence**

```
dir ./food ?
    no: mkdir ./food
```

### **Reading**

```
food read food.txt
```

### **Writing**

```
write food.txt Meat
```

### **Appending**

```
append food.txt "\nFish"
```

### **Copying**

```
copy food.txt backup.txt
```

### **Moving**

```
move food.txt storage/food.txt
```

### **Deleting**

```
drop food.txt
```

### **Directory listing**

```
each path in files ./food:
    say path
```

File paths do not require quotation marks unless they contain whitespace or otherwise ambiguous syntax.

```
file ./config.json ?
    no: exit 1

file "My Files/config.json" ?
    no: exit 1
```

Conventional function-call syntax remains available.

```
file(path)
read(path)
write(path, content)
```

All filesystem operations are standard library functions rather than dedicated language constructs.

## **R02. Errors**

Caveman Code supports structured error handling through `try`, `catch`, and `finally`.

```
try:
    data read config.json
    say data
catch err:
    say Bad thing: {err message}
```

Errors can be raised explicitly using `fail`.

```
do divide a b:
    b == 0 ?
        fail Cannot divide by zero

    give a / b
```

A `finally` block executes regardless of whether an error occurred.

```
try:
    work
catch err:
    say err message
finally:
    cleanup
```

Errors expose structured data that can be accessed through ordinary property notation.

```
try:
    content read path
catch err:
    say Error: {err message}
    say Code: {err code}
```

The `exit` function terminates program execution with a specified process exit status.

```
exit 1
```

Unhandled errors terminate the program with a nonzero exit status.

## **S02. Modules**

Modules organize related functions, types, constants, and other declarations into reusable units.

Import a standard library module:

```
use math
use json
```

Import a local module:

```
use ./helpers.cave
```

Import selected declarations:

```
use sqrt pow from math
```

Imported functions can be called directly.

```
result sqrt 16
say result // 4
```

Functions can also be accessed through their module namespace.

```
result math sqrt 16
say result
```

Dot notation is optional.

```
result math.sqrt 16
```

Namespace qualification identifies a function belonging to a module. It does not represent a method call on an object.

### **Exports**

Declarations are private to their module unless explicitly exported using `share`.

```
share do add a b:
    give a + b
```

Export a constant:

```
share fix version 1.0.0
```

Export a structure:

```
share thing Person:
    name: str
    age: int
```

Modules provide encapsulation through declaration visibility rather than object-oriented access modifiers.

## **T02. Structures**

Structures define reusable data layouts with named, typed fields.

They are comparable to structures in procedural languages such as C and Odin. A structure describes data rather than combining data with executable behavior.

Structures are declared using `thing`.

```
thing Person:
    name: str
    age: int
    hungry: bool yes
```

Create a structure value:

```
bob Person {
    name: Bob
    age: 30
}
```

Fields can have default values. Fields without defaults must be initialized.

### **Field access**

```
say bob name
say bob age
say bob hungry
```

Dot notation is optional.

```
say bob.name
say bob name
```

### **Field modification**

```
bob hungry no
bob age + 1
```

### **Functions operating on structures**

Behavior is defined independently from data.

```
thing Person:
    name: str
    hungry: bool yes

do greet person:Person:
    say Me {person name}

do eat person:Person:
    person hungry no
```

Create a value and pass it to functions.

```
bob Person {name: Bob}

greet bob
eat bob

say bob hungry // no
```

There is no implicit receiver or `self` parameter. A function receives every value it operates on explicitly.

### **Nested structures**

Structures can contain other structures.

```
thing Address:
    city: str
    country: str

thing Person:
    name: str
    address: Address
```

Initialize nested data:

```
bob Person {
    name: Bob
    address: Address {
        city: Seattle
        country: USA
    }
}
```

Access nested fields:

```
say bob address city
```

Or use dot notation:

```
say bob.address.city
```

Caveman Code does not support classes, methods, inheritance, constructors as special executable declarations, implicit receivers, or object-oriented method dispatch.

Structures, independent functions, and modules provide the fundamental mechanisms for organizing programs.

## **U02. Asynchronous Operations**

Asynchronous operations allow programs to perform work without unnecessarily blocking execution.

Use `wait` to await the result of an asynchronous operation.

```
use http

response wait http get https://example.com

say response body
```

The expression `http get` identifies the `get` function within the `http` module.

### **Concurrent tasks**

Use `spawn` to start independent tasks.

```
a spawn fetch url1
b spawn fetch url2

say wait a
say wait b
```

### **Asynchronous functions**

Functions that perform asynchronous operations can be declared using `async do`.

```
async do fetch url:
    response wait http get url
    give response body
```

Multiple asynchronous operations can be combined into a single workflow.

```
use http

urls [
    https://example.com
    https://example.org
]

tasks []

each url in urls:
    push tasks (spawn http get url)

each task in tasks:
    response wait task
    say response status
```

`spawn` starts a task. `wait` waits for its result.

The runtime manages task scheduling and asynchronous I/O.

## **V02. Comments**

Single-line comments begin with `//`.

```
// Read configuration

config read config.json
```

Multiline comments use `/*` and `*/`.

```
/*
    Read configuration.
    Validate required fields.
    Process input files.
*/
```

Comment delimiters are recognized outside quoted strings and path or URL tokens.

```
url https://example.com // Server address
```

Comments have no effect on program execution.

## **W02. Optional Syntax**

Caveman Code supports conventional delimiters wherever they improve readability or resolve ambiguity. These delimiters can be omitted when the compiler can determine the intended expression.

### **Quotation marks**

```
name Bob
name "Bob"
```

### **Parentheses**

```
add 2 3
add(2 3)
```

### **Commas**

```
add 2 3
add 2, 3
```

### **Square brackets**

```
numbers 1 2 3
numbers [1 2 3]
```

### **Index brackets**

```
say numbers 0
say numbers[0]
```

### **Property access dots**

```
say person name
say person.name
```

### **Namespace qualification dots**

```
result math sqrt 16
result math.sqrt 16
```

### **Function-call delimiters**

```
push food apple
push(food apple)
push(food, apple)
```

### **Nested function calls**

The compiler uses known function signatures to determine argument boundaries.

```
do add a b => a + b
do square x => x * x

result square add 2 3
```

Equivalent to:

```
result square(add(2, 3))
```

Output:

```
25
```

Parentheses remain available to explicitly group complex expressions.

```
result add (2 * 3) (4 + 5)
```

Output:

```
15
```

Optional syntax is a property of the language grammar. It does not authorize the compiler to make arbitrary assumptions about developer intent.

## **X02. Blocks and Syntax Resolution**

### **Blocks**

Indentation defines the structure of executable blocks.

```
hungry ?
    yes:
        food hunt
        eat food
    no:
        sleep
```

Each indentation level consists of four spaces. Tabs are not permitted for indentation.

Braces are reserved for map literals, structure initialization, and string interpolation.

Newlines terminate statements unless they occur inside a delimited expression or an explicitly continued pipeline.

### **Identifier resolution**

A bare word can represent a literal string, variable, function, type, property, or module.

The compiler determines its meaning using grammatical context and known declarations.

```
name Bob

say name // Bob
say Fred // Fred
```

A known identifier refers to its declared symbol. An unknown word in a value position represents literal text.

Quotation marks force interpretation as a string.

```
name Bob

other "name"
```

Reserved keywords and recognized literal values retain their language-defined meaning unless quoted.

```
answer yes
text "yes"
```

### **Assignment resolution**

An undeclared identifier in an assignment position introduces a variable.

```
age 30
```

A subsequent assignment updates the existing variable.

```
age 40
```

An explicit type annotation determines the expected type.

```
message: str Hello world
```

### **Multiple values**

Multiple values in an assignment form a list unless the surrounding context establishes another interpretation.

```
food meat fish berries
```

A known function consumes its expected arguments.

```
result add 2 3
```

A known string type consumes the remaining text as one string.

```
message: str Hello world
```

String-oriented functions such as `say` and `fail` support unquoted multiword text.

```
say Hello world
fail File not found
```

They also accept expressions.

```
say age + 1
say person name
```

When the entire argument can be resolved as a valid expression, it is evaluated. Otherwise, the text is interpreted according to the function's string argument rules.

### **Function resolution**

Known function names in callable positions introduce function calls.

```
do greet name:
    say Hello {name}

greet Bob
```

Identifiers that do not represent functions can receive assigned values.

```
name Bob
```

Functions with known signatures consume the corresponding number of arguments.

```
do add a b => a + b

result add 2 3
```

Function resolution does not involve implicit receivers or method lookup on data values.

### **Property resolution**

The compiler uses the type and structure of a value to resolve subsequent property names.

```
person {name: Bob age: 30}

say person name

person age 40
person age + 1
```

Dot notation can explicitly identify property access.

```
person.age 40
say person.age
```

Nested property paths are resolved sequentially.

```
say person address city
```

### **Index resolution**

Lists and strings support positional access.

```
food meat fish berries

say food 0
say food[0]
```

An indexed target followed by a value updates the selected element, provided the collection is mutable.

```
food[0] apple

say food 0 // apple
```

Explicit brackets remain available when an index assignment or arithmetic expression would otherwise be ambiguous.

### **Namespace resolution**

Modules can qualify names using spaces or dots.

```
use math

result math sqrt 16
result math.sqrt 16
```

The compiler resolves `math` as a module namespace and `sqrt` as a function exported by that module.

Data values do not participate in namespace-based function lookup.

### **Arithmetic resolution**

A standalone arithmetic statement with a mutable assignment target implicitly modifies that target.

```
age + 1
```

The same expression inside a function argument or another assignment produces a value without modifying the original variable.

```
result age + 1
say age + 1
```

### **Ambiguity resolution**

The compiler uses grammatical context, declared symbols, type information, function signatures, and explicit delimiters to resolve expressions.

When more than one valid interpretation remains, the compiler reports an ambiguity error and requires additional syntax.

For example, parentheses can explicitly identify nested function calls.

```
result add (square 2) (square 3)
```

Quotation marks can distinguish literal text from a known identifier.

```
name Bob
say "name"
```

Square brackets can explicitly distinguish a list from a scalar value.

```
food [meat]
```

Caveman Code performs deterministic compilation. It does not use probabilistic interpretation or natural-language inference to determine program behavior.

## **Y02. Compilation and Execution**

Caveman Code source files use the `.cave` extension.

The language is designed around ahead-of-time compilation with support for direct script execution through the same compiler infrastructure.

### **Running source code**

```
cave run hello.cave
```

The compiler translates the source program into executable code and runs it immediately.

Temporary or cached executable binaries can be used to avoid unnecessary recompilation.

### **Building native executables**

```
cave build hello.cave
```

Run the resulting executable:

```
./hello
```

Native executables do not require the Caveman Code compiler to be installed on the target system, provided their runtime dependencies are available.

### **Generating C source**

```
cave emit hello.cave --target c
```

The initial compiler backend generates C source code. An existing C compiler translates the generated source into native machine code.

This approach provides access to mature compiler infrastructure, platform support, optimization capabilities, and native interoperability without requiring Caveman Code to implement its own machine-code generation backend.

### **Static analysis**

Validate source code without executing it.

```
cave check hello.cave
```

### **Formatting**

Format source code according to the language's canonical formatting conventions.

```
cave fmt hello.cave
```

The formatter should favor concise notation while preserving explicit delimiters wherever they are necessary to retain the program's meaning.

### **Compiler architecture**

Optional syntax is normalized into a canonical internal representation before code generation.

For example, all these expressions:

```
push food apple
push(food apple)
push(food, apple)
push(food, "apple")
```

Represent the same function invocation when `apple` resolves to literal text.

The resulting internal representation is independent of the original surface notation.

### **Runtime**

A lightweight runtime provides facilities that cannot be represented directly through primitive C operations.

These include strings, dynamic collections, memory management, filesystem operations, structured errors, dynamic values, and asynchronous task execution.

The runtime is intended to be linked into generated applications.

## **Z02. Complete Example**

The following program reads a configuration file, validates its contents, processes files from an input directory, and writes the results into an output directory.

```
use json

fix path config.json

file path ?
    no:
        say Config missing
        exit 1

config json parse read path

"input" in config ?
    no: fail Input missing

"output" in config ?
    no: fail Output missing

dir config input ?
    no: fail Input directory missing

dir config output ?
    no: mkdir config output

do process path:
    content read path
    give upper trim content

count 0

each path in files config input:
    not file path ?
        skip

    try:
        content process path
        target "{config output}/{basename path}"

        write target content
        count + 1

        say Done: {path}
    catch err:
        say Failed: {path}: {err message}

say Processed {count} files
```

The program demonstrates optional delimiters, space-based assignments, question-based conditional execution, nested function calls, namespace qualification, property access, iteration, string interpolation, and structured error handling.

## **AA01. Language Philosophy**

The fundamental principle of Caveman Code is that source code should not repeat information the compiler already possesses.

### **Values without unnecessary quotation marks**

```
name Bob
```

### **Assignments without assignment operators**

```
age 30
```

### **Updates without compound assignment operators**

```
age + 1
```

### **Function calls without unnecessary delimiters**

```
result add 2 3
```

### **Collections without unnecessary brackets or separators**

```
food meat fish berries
```

### **Properties without unnecessary dots**

```
say person name
```

### **Behavior without object-oriented ceremony**

```
push food apple
pop food
```

### **Conditions expressed as questions**

```
file config.json ?
    no: exit 1
```

### **Composition through independent functions**

```
read config.json
    |> json parse
    |> validate
    |> process
```

Caveman Code prioritizes semantic information over syntactic overhead. It retains familiar computational concepts while reducing the amount of notation required to express them.

Its design is centered on readability, deterministic execution, procedural simplicity, functional composition, native compilation, and efficient interaction with AI coding agents.

**Don't write what the computer already knows.**

*Specification status:* This document defines the proposed language design and intended semantics. The implementation-level specification will additionally need a formal grammar, precise ambiguity-resolution rules, memory ownership and mutation semantics, concrete numeric representations, and a runtime ABI. These implementation details remain open rather than introducing additional architectural commitments at this stage.