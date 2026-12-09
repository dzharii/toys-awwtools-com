/* cc -std=c99 -fdiagnostics-color=never day08-part1.c -o day08-part1 && ./day08-part1 */

#include <stdlib.h>
#include <stdio.h>
#include <stdbool.h>
#include <string.h>

#define min(a, b) (((a) > (b)) ? (b) : (a))


#define Seed "tgvndjps"
#define Password_Start 1404
#define Password_Length 16


int main(void) {

  const char* seed = Seed;
  enum {
    BUFF_CAP = Password_Start /*<span class="marker">*/- 1 /*</span>*/+ Password_Length,
    BUFF_SIZE = BUFF_CAP + 1,
  };

  char* buff = malloc(BUFF_SIZE);
  if (!buff) return EXIT_FAILURE;

  size_t write_pos = strlen(seed);
  size_t batch_size = 1;

  memcpy(buff, seed, write_pos);
  buff[write_pos] = '\0';

  bool out_of_bound = false;

  for (size_t i = 0; /*<span class="march">*//*<span class="pencil-circle">*/!/*</span>*/out_of_bound/*</span>*/; i++, batch_size++) {
    for (size_t r = 0; r < batch_size; r++) {
      size_t write_index = write_pos + r;

      if (write_index >= BUFF_CAP) {
        /*<span class="march">*/out_of_bound/*</span>*/ = true;
        break;
      }

      size_t read_index = i + batch_size - 1 - r;
      /*<span class="confetti">*/buff[write_index] = buff[read_index];/*</span>*/
    }

    write_pos = min(write_pos + batch_size, BUFF_CAP);
    buff[write_pos] = /*<span class="slow">*/'\0';/*</span>*/
  }

  printf("%s\n", buff);
  printf("Password: %s\n", buff + Password_Start/*<span class="marker">*/- 1/*</span>*/);
  printf("Len %d\n", strlen(buff + Password_Start - 1));

  free(buff);

  return EXIT_SUCCESS;

}

/*<folio-comments>%7B%22version%22%3A1%2C%22source%22%3A%221264%3A1a4e6e6a%22%2C%22comments%22%3A%5B%7B%22id%22%3A%22c1%22%2C%22start%22%3A382%2C%22end%22%3A387%2C%22text%22%3A%22Password%20Start%20a%201%20based%20index%22%2C%22quote%22%3A%22%20-%201%20%22%7D%2C%7B%22id%22%3A%22c2%22%2C%22start%22%3A1145%2C%22end%22%3A1159%2C%22text%22%3A%221-based%20indexing%22%2C%22quote%22%3A%22Password_Start%22%7D%2C%7B%22id%22%3A%22c3%22%2C%22start%22%3A818%2C%22end%22%3A829%2C%22text%22%3A%22At%20first%2C%20I%20wanted%20to%20read%20in%20the%20normal%20order%20and%20write%20in%20reverse%20order%20how%20the%20task%20says.%20But%20it%20is%20easier%20to%20read%20in%20reverse%20order%20and%20write%20in%20the%20normal%20order%22%2C%22quote%22%3A%22write_index%22%7D%2C%7B%22id%22%3A%22c4%22%2C%22start%22%3A954%2C%22end%22%3A991%2C%22text%22%3A%22Look%20how%20beautiful%20this%20line%20is%22%2C%22quote%22%3A%22buff%5Bwrite_index%5D%20%3D%20buff%5Bread_index%5D%3B%22%7D%2C%7B%22id%22%3A%22c5%22%2C%22start%22%3A1076%2C%22end%22%3A1081%2C%22text%22%3A%22This%20wasn't%20necessary%2C%20but%20I%20did%20printf%20a%20lot%22%2C%22quote%22%3A%22'%5C%5C0'%3B%22%7D%5D%7D</folio-comments>*/
