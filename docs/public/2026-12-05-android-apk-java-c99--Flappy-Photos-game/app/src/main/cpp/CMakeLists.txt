cmake_minimum_required(VERSION 3.22)
project(flappyc C)

add_library(flappy_core STATIC
    game/flappy_game.c
)

target_include_directories(flappy_core
    PUBLIC
        ${CMAKE_CURRENT_SOURCE_DIR}/include
)

target_compile_features(flappy_core PUBLIC c_std_99)
set_target_properties(flappy_core PROPERTIES
    C_EXTENSIONS OFF
    POSITION_INDEPENDENT_CODE ON
)

target_compile_options(flappy_core PRIVATE
    -Wall
    -Wextra
    -Wpedantic
)

add_library(flappyandroid SHARED
    android/jni_bridge.c
)

target_compile_features(flappyandroid PRIVATE c_std_99)
set_target_properties(flappyandroid PROPERTIES C_EXTENSIONS OFF)
target_compile_options(flappyandroid PRIVATE
    -Wall
    -Wextra
    -Wpedantic
)

target_link_libraries(flappyandroid
    PRIVATE
        flappy_core
        android
)
