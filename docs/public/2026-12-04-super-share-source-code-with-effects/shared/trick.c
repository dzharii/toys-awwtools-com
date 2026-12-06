#include <stdbool.h>



bool is_power_of_two(unsigned value) {

    if (value == 0) {
        return false;
    }


    return
        (value & (value - 1)) == 0
    ;
}
