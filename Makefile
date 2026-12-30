.PHONY: compare test test262 library build init

JOBS ?= 4

compare: build
	python3 compare.py

test: build
	python3 compare.py --strict

test262: build
	python3 compare.py --test262

library: build
	cd libraries/change-case && npm ci && npm run build
	python3 compare.py libraries/change-case/dist/check.js

build: init
	cmake -S . -B out -DCMAKE_BUILD_TYPE=Release
	cmake --build out --parallel $(JOBS)
	$(MAKE) -C vendor/quickjs -j$(JOBS) qjs

init:
	@test -f vendor/primjs/BUILD.gn && test -f vendor/quickjs/Makefile || git submodule update --init
