#include <stdbool.h>

/*
@folio
[power-note]:
    type: note
    tone: praise
    title: One invariant, one expression
    body: |
        A positive power of two has exactly one set bit. Clearing
        its lowest set bit therefore produces zero.
[answer-value]:
    type: value
    label: Example n
    value: 64
[trick-light]:
    type: effect
    target: bitwise-test
    effect: fire
*/

bool is_power_of_two(unsigned value) {
    /*<fold id="guard" label="Handle the boundary case" collapsed="true">*/
    if (value == 0) {
        return false;
    }
    /*</fold>*/

    return /*<anchor id="bitwise-test">*//*<spoiler id="answer" label="Reveal the bitwise proof">*/
        /*<value ref="answer-value">*//*<note ref="power-note">*/(value & (value - 1)) == 0/*</note>*//*</value>*/
    /*</spoiler>*//*</anchor>*/;
}
