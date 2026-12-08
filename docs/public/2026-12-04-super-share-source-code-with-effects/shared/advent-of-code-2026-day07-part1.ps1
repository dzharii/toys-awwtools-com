# Advent of Code 2026 - Day 7, Part 1: a simultaneous-equations solution
# Problem: https://adventofcode.com/2026/day/7
#
# The task is to recover SHOVEL's coordinates from absolute positions,
# relative offsets, and midpoint constraints. Extra locations can be unrelated.
# This presentation preserves the supplied day7-part1.ps1 solving algorithm.
# The small input below is invented for explanation, not a personal puzzle input.
#
# READING MAP
#   1. Translate each sentence into one linear equation.
#   2. Solve the same coefficients for X and Y in a single augmented matrix.
#   3. Report a location only when no free variable can still move it.
#
# WORKED PICTURE (coordinates, not a drawing to scale)
#
#   A = (10,20) -- add (4,-2) --> B = (14,18)
#                                   |
#                          midpoint with C = (6,10)
#                                   |
#                             SHOVEL = (10,14)
#
#   U = V + (0,0) is a separate, unanchored component:
#   U and V coincide, but neither has a unique absolute position.
#
# The repeated fact about B is consistent redundancy. Keeping it illustrates
# why the number of equations need not equal the number of locations.
$data = @"
SHOVEL is between B and C
B is +4,-2 from A
C is at 6,10
A is at 10,20
B is at 14,18
U is +0,+0 from V
"@.Trim()

$lines = $data -split '\r?\n'

# Each location gets one coefficient column. Each equation is initially sparse:
# Terms maps a location name to its coefficient; X and Y hold the two constants.
$ids = @{}
$equations = @()
$calc = @{}

foreach ($line in $lines) {
    $terms = @{}
    $x = 0
    $y = 0

    if ($line -match '^(\w+) is at (\d+),(\d+)$') {
        $id = $Matches[1]

        # Absolute position: P = (x,y), so the coefficient of P is 1.
<#<span class="marker">#>        $terms[$id] = 1<#</span>#>
        $x = [double]$Matches[2]
        $y = [double]$Matches[3]

    } elseif ($line -match '^(\w+) is between (\w+) and (\w+)$') {
        $id = $Matches[1]
        $id1 = $Matches[2]
        $id2 = $Matches[3]

        # Midpoint: P = (A+B)/2 becomes 2P - A - B = 0.
        # Accumulating rather than assigning also handles repeated names.
<#<span class="marker">#>        $terms[$id] += <#<span class="underline">#>2<#</span>#>
        $terms[$id1] -= 1
        $terms[$id2] -= 1<#</span>#>

    } elseif ($line -match '^(\w+) is ([+-]\d+),([+-]\d+) from (\w+)$') {
        $id = $Matches[1]
        $id1 = $Matches[4]

        # Offset: P = A + delta becomes P - A = delta.
<#<span class="underline">#>        $terms[$id] += 1
        $terms[$id1] -= 1

        $x = [double]$Matches[2]
        $y = [double]$Matches[3]<#</span>#>

    } else {
        throw "Unrecognized line: $line"
    }

    foreach ($id in $terms.Keys) {
        if (-not $ids.ContainsKey($id)) {
            $ids[$id] = $ids.Count
        }
    }

    $equations += @{
        Terms = $terms
        X = $x
        Y = $y
    }
}

$n = $ids.Count
$m = $equations.Count

Write-Host "Identifiers = $n"
Write-Host "Equations = $m"

# MATRIX PICTURE
#
#   [ coefficients for n locations | X constant | Y constant ]
#   [          one equation        |     x      |     y      ]
#
# For SHOVEL between B and C, the named coefficients are:
#   SHOVEL: 2, B: -1, C: -1; both constants are zero.
# Actual column order comes from $ids, not alphabetic location order.
# Row operations act on both final columns, solving two systems together.
$matrix = @()

foreach ($equation in $equations) {
<#<span class="marker">#>    $row = [double[]]::new($n + 2)<#</span>#>

    foreach ($id in $equation.Terms.Keys) {
        $row[$ids[$id]] = $equation.Terms[$id]
    }

<#<span class="underline">#>    $row[$n] = $equation.X
    $row[$n + 1] = $equation.Y<#</span>#>

    # The unary comma keeps the numeric row as ONE array element.
    # Without it, PowerShell would enumerate the row and flatten the matrix.
<#<span class="warning">#>    $matrix += ,$row<#</span>#>
}

# GAUSS-JORDAN ELIMINATION
#
# For each usable column:
#   choose a pivot -> swap it into place -> make the pivot 1
#   -> subtract its contribution from EVERY other row.
#
# Eliminating above and below each pivot avoids a separate back-substitution.
# For m equations and n locations, dense storage uses O(m*n) space and the
# elimination takes O(m*n*min(m,n)) work. This is general, not a sparse solver.
#
# Double arithmetic needs a tolerance. This absolute epsilon and the final
# rounding are pragmatic numerical choices, not exact rational arithmetic.
<#<span class="warning">#>$epsilon = 0.00000001<#</span>#>
$pivotRow = 0
$pivots = @{}

for ($col = 0; $col -lt $n; $col++) {
    if ($pivotRow -ge $m) {
        break
    }

    $bestRow = $pivotRow

    # Partial pivoting: use the largest remaining magnitude in this column.
    # This avoids dividing by a needlessly tiny pivot.
    for ($r = $pivotRow + 1; $r -lt $m; $r++) {
<#<span class="spotlight">#>        if ([math]::Abs($matrix[$r][$col]) -gt [math]::Abs($matrix[$bestRow][$col])) {<#</span>#>
            $bestRow = $r
        }
    }

    # No usable pivot means a free column, not necessarily a contradiction.
<#<span class="warning">#>    if ([math]::Abs($matrix[$bestRow][$col]) -lt $epsilon) {<#</span>#>
        continue
    }

    $temp = $matrix[$pivotRow]
    $matrix[$pivotRow] = $matrix[$bestRow]
    $matrix[$bestRow] = $temp

    $row = $matrix[$pivotRow]
    $divisor = $row[$col]

    # Normalize coefficients AND both coordinate constants.
    for ($c = $col; $c -lt ($n + 2); $c++) {
<#<span class="underline">#>        $row[$c] /= $divisor<#</span>#>
    }

    for ($r = 0; $r -lt $m; $r++) {
        if ($r -eq $pivotRow) {
            continue
        }

        $target = $matrix[$r]
        $factor = $target[$col]

        if ([math]::Abs($factor) -lt $epsilon) {
            continue
        }

        # Core row operation: target <- target - factor * pivot.
        # The target's current column becomes zero; X and Y stay consistent.
        for ($c = $col; $c -lt ($n + 2); $c++) {
<#<span class="marker">#>            $target[$c] -= $factor * $row[$c]<#</span>#>
        }
    }

    # Remember which reduced row belongs to this location's column.
<#<span class="underline">#>    $pivots[$col] = $pivotRow<#</span>#>
    $pivotRow += 1
}

# A leftover zero-coefficient row with a nonzero constant says 0 = nonzero:
# the input constraints contradict one another. A redundant 0 = 0 is fine.
for ($r = $pivotRow; $r -lt $m; $r++) {
    if ([math]::Abs($matrix[$r][$n]) -gt $epsilon -or
        [math]::Abs($matrix[$r][$n + 1]) -gt $epsilon) {
<#<span class="warning">#>        throw "The equations are inconsistent"<#</span>#>
    }
}

# A pivot alone does NOT prove that a coordinate is unique.
# A row like P - Q = 5 still lets P move if Q is a free variable.
# A location is resolved only when its reduced row has no other coefficients.
foreach ($id in $ids.Keys) {
    $col = $ids[$id]

    if (-not $pivots.ContainsKey($col)) {
        Write-Host "UNRESOLVED $id"
        continue
    }

    $row = $matrix[$pivots[$col]]
    $resolved = $true

    for ($c = 0; $c -lt $n; $c++) {
<#<span class="marker">#>        if ($c -ne $col -and [math]::Abs($row[$c]) -gt $epsilon) {<#</span>#>
            $resolved = $false
            break
        }
    }

    if (-not $resolved) {
        Write-Host "UNRESOLVED $id"
        continue
    }

    $x = [math]::Round($row[$n], 8)
    $y = [math]::Round($row[$n + 1], 8)

    $calc[$id] = @($x, $y)

    Write-Host "$id = $($calc[$id])"
}

Write-Host "Total identifiers = $n"
Write-Host "Total calculated = $($calc.Count)"
Write-Host "Total unresolved = $($n - $calc.Count)"

# Expected for this invented example: SHOVEL = 10 14.
# A, B, C and SHOVEL are resolved; U and V intentionally remain unresolved.
# Hashtable enumeration may print locations in a different order each run.
<#<span class="ribbon">#>Write-Host "SHOVEL = $($calc['SHOVEL'])"<#</span>#>
