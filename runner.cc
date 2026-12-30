#include <cstdio>
#include <cstring>
#include <fstream>
#include <iterator>
#include <string>

extern "C" {
#include "quickjs/include/quickjs-libc.h"
}

// Lynx builds with LYNX_SIMPLIFY=0, which removes the file loader and console
// used by PrimJS's own qjs. Provide only the host APIs needed by the tests.
static LEPUSValue log_args(LEPUSContext* ctx, LEPUSValueConst, int argc, LEPUSValueConst* argv) {
  for (int i = 0; i < argc; ++i) {
    const char* text = LEPUS_ToCString(ctx, argv[i]);
    if (!text) return LEPUS_EXCEPTION;
    if (i) std::putchar(' ');
    std::fputs(text, stdout);
    LEPUS_FreeCString(ctx, text);
  }
  std::putchar('\n');
  return LEPUS_UNDEFINED;
}

static LEPUSValue collect(LEPUSContext* ctx, LEPUSValueConst, int, LEPUSValueConst*) {
  LEPUS_RunGC(LEPUS_GetRuntime(ctx));
  return LEPUS_UNDEFINED;
}

static int run(LEPUSContext* ctx, const char* path, const std::string& source, bool check_rejections) {
  auto global = LEPUS_GetGlobalObject(ctx);
  auto console = LEPUS_NewObject(ctx);
  LEPUS_SetPropertyStr(ctx, console, "log", LEPUS_NewCFunction(ctx, log_args, "log", 1));
  LEPUS_SetPropertyStr(ctx, global, "console", console);
  LEPUS_SetPropertyStr(ctx, global, "print", LEPUS_NewCFunction(ctx, log_args, "print", 1));
  auto standard = LEPUS_NewObject(ctx);
  LEPUS_SetPropertyStr(ctx, standard, "gc", LEPUS_NewCFunction(ctx, collect, "gc", 0));
  LEPUS_SetPropertyStr(ctx, global, "std", standard);
  LEPUS_FreeValue(ctx, global);

  auto value = LEPUS_Eval(ctx, source.c_str(), source.size(), path, LEPUS_EVAL_TYPE_GLOBAL);
  if (LEPUS_IsException(value)) {
    lepus_std_dump_error(ctx);
    return 1;
  }
  LEPUS_FreeValue(ctx, value);

  LEPUSContext* job_ctx;
  int status;
  while ((status = LEPUS_ExecutePendingJob(LEPUS_GetRuntime(ctx), &job_ctx)) > 0) {}
  if (status < 0) {
    lepus_std_dump_error(job_ctx);
    return 1;
  }
  if (check_rejections && LEPUS_MoveUnhandledRejectionToException(ctx)) {
    lepus_std_dump_error(ctx);
    return 1;
  }
  return 0;
}

int main(int argc, char** argv) {
  bool ignore_rejections = argc == 3 && std::strcmp(argv[1], "--no-unhandled-rejection") == 0;
  if (argc != 2 && !ignore_rejections) {
    std::fprintf(stderr, "Usage: primjs [--no-unhandled-rejection] script.js\n");
    return 2;
  }
  const char* path = argv[argc - 1];
  std::ifstream file(path, std::ios::binary);
  if (!file) {
    std::perror(path);
    return 2;
  }
  std::string source{std::istreambuf_iterator<char>(file), {}};
  auto rt = LEPUS_NewRuntime();
  if (!rt) return 2;
  auto ctx = LEPUS_NewContext(rt);
  if (!ctx) {
    LEPUS_FreeRuntime(rt);
    return 2;
  }
  lepus_std_add_helpers(ctx, 0, nullptr);
  int status = run(ctx, path, source, !ignore_rejections);
  lepus_std_free_handlers(rt);
  LEPUS_FreeContext(ctx);
  LEPUS_FreeRuntime(rt);
  return status;
}
