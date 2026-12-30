cmake_minimum_required(VERSION 3.16)
project(primjs_compat LANGUAGES CXX)
find_package(Threads REQUIRED)

# Mirrors lynx/third_party/quickjs/BUILD.gn (source build, bytecode opt off).
set(src "${CMAKE_CURRENT_SOURCE_DIR}/vendor/primjs/src")
set(qjs "${src}/interpreter/quickjs/source")
file(GLOB sources CONFIGURE_DEPENDS
    "${src}/basic/log/*.cc" "${src}/gc/*.cc" "${src}/inspector/*.cc"
    "${src}/inspector/*/*.cc" "${qjs}/*.cc")
list(REMOVE_ITEM sources "${qjs}/quickjs-opt-bytecode.cc")
add_executable(primjs runner.cc ${sources})
target_compile_features(primjs PRIVATE cxx_std_17)
target_include_directories(primjs PRIVATE "${src}" "${src}/interpreter")
target_compile_definitions(primjs PRIVATE
    ENABLE_LEPUSNG ENABLE_QUICKJS_DEBUGGER LYNX_SIMPLIFY=0 LYNX_DEV
    CONFIG_VERSION="2019-09-10")
set_source_files_properties("${qjs}/quickjs-libc.cc" PROPERTIES COMPILE_DEFINITIONS _GNU_SOURCE)
target_compile_options(primjs PRIVATE
    -Wno-unused-private-field -Wno-unused-variable -Wno-unused-local-typedef
    -Wno-sometimes-uninitialized -Wno-uninitialized -Wno-unused-function
    -Wno-reorder-init-list -Wno-format -Wno-unused-but-set-variable
    -Wno-unknown-warning-option -Wno-newline-eof -Wno-sign-compare -Wno-c99-designator)
if(CMAKE_SYSTEM_NAME STREQUAL "Linux" AND NOT CMAKE_BUILD_TYPE STREQUAL "Debug")
    target_compile_options(primjs PRIVATE -O2)
else()
    target_compile_options(primjs PRIVATE -Oz)
endif()
target_link_libraries(primjs PRIVATE Threads::Threads ${CMAKE_DL_LIBS})
