/*<span class="muted">*/console.log('Hello, World!');/*</span>*/

const data1 =
`#...#
.....
.....
.....
#...#`;

const data2 =
`#####
#####
#####
#####
#####`;


import fs from 'node:fs';

let data = '';

try {
  data = fs.readFileSync(/*<span class="debt">*/'input3333.txt'/*</span>*/, 'utf8');
  //console.log(data);
} catch (err) {
    console.error(err);
}


(/*<span class="box">*/function solve(data, countSquares, onResult)/*</span>*/ {
    if (!data) /*<span class="fragile">*/throw "invalid_data_empty"/*</span>*/;

    let map = data.split(/\r?\n/).map(row => row.split(''));
    // console.log(JSON.stringify(map));

    let count = 0;

    for (let row = 0; row < map.length; row++) {
	for (let col = 0; col < map[row].length; col++) {
	    if (map[row][col] === '#') {
		/*<span class="added">*/count += countSquares(map, row, col)/*</span>*/;
	    }
	}
    }
    onResult(count);
})(data, countSquares, result);

function countSquares(map, row, col) {
    function exists(row, col) {
	return /*<span class="warning">*/map[row] && map[row][col]/*</span>*/;
    }

    let count = 0;

    for (let delta = 1; /*<span class="big-arrow">*/exists(row, col + delta)/*</span>*/; delta++) {

	const exist = exists(row, col + delta)
	      && exists(row + delta, col)
	      && exists(row + delta, col + delta);

	if (!exist) /*<span class="fragile">*/break/*</span>*/;

	const found =
	      (map[row][col + delta] === '#')
	      + (map[row + delta][col] === '#')
              + (map[row + delta][col + delta] === '#');
	// console.log(`Found ${found}; delta = ${delta}; map[+delta][+delta] = ${map[row + delta][col + delta]}`);
	if (/*<span class="verified">*/found == 3/*</span>*/) /*<span class="burst">*/count++/*</span>*/;
    }

    return count;
}

// 0123456
//0#.....#
//1.......
//2.......
//3.......
//4.......
//5.......
//6#.....#


function result(count) {
    console.log(`Result: ${count}`);
}