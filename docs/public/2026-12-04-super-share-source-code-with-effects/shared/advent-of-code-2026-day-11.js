import fs from 'node:fs/promises';

// const file = await fs.open('test.data.txt');
const file = await fs.open(/*<span class="pencil-circle">*/'production.data.txt'/*</span>*/);

let acc = 2026;
for await (const line of file.readLines()) {
    //console.log(line);
    let mod = line.split('=')[1];
    let ifMatch = mod.match(/\s*if(.+)$/);
    if (ifMatch) {
      mod = mod.replace(/\s*if.+$/, '');
      mod = `(${ifMatch[1]}) ? ${mod} : acc`;
    }
    mod = `acc = ${mod};`
    /*<span class="march" style="font-size: 2em">*/eval(mod);/*</span>*/
    console.log(`    mod = ${mod} acc = ${acc}`);

}
console.log(`acc = ${acc}`);