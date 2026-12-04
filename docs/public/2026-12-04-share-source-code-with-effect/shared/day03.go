package main

import (
	"bufio"
	"fmt"
	"io"
	"os"
)

type vec2 struct {
	row int
	col int
}

type area struct {
	rows  int
	cols  int
	trees map[vec2]bool
}

// at reports whether a tree grows at the given position.
func (a *area) at(p vec2) bool {
	if a.cols == 0 {
		return false
	}
	p.col %= a.cols
	return a.trees[p]
}

// count follows a slope until it reaches the edge of the area.
func (a *area) count(step vec2) int {
	trees := 0
	for p := (vec2{}); p.row < a.rows; {
		if a.at(p) {
			trees++
		}
		p = vec2{p.row + step.row, p.col + step.col}
	}
	return trees
}

// parseArea parses a textual representation of a tree area. Each line must
// end with '\n'.
func parseArea(r *bufio.Reader) (*area, error) {
	var a area
	a.trees = make(map[vec2]bool)

	row, col := 0, 0
	for {
		char, err := r.ReadByte()
		if err == io.EOF {
			break
		}
		if err != nil {
			return &area{}, err
		}

		switch char {
		case '#':
			a.trees[vec2{row, col}] = true
		case '.': // no-op
		case '\n':
			if row == 0 {
				a.cols = col
			}
			a.rows = row + 1
			row++
			col = 0
		default:
			return &area{}, fmt.Errorf("parseArea: unexpected byte %q", char)
		}

		if char != '\n' {
			col++
		}
	}

	return &a, nil
}

func main() {
	a, err := parseArea(bufio.NewReader(os.Stdin))
	if err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}

	// Count the trees encountered on the way down.
	slope := vec2{row: 1, col: 3}
	fmt.Println(a.count(slope))
}
