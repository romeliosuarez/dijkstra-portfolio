CXX ?= g++
EMXX ?= em++
NODE ?= node
STANDARD := -std=c++20
WARNINGS := -Wall -Wextra -Wpedantic -Wshadow -Wconversion -Wno-sign-conversion
HEADERS := $(wildcard *.hpp)
CLIENT := ../component/client

.PHONY: all test wasm clean

all: test wasm

test: build/engine_test
	./build/engine_test

build/engine_test: tests/engine_test.cpp engine.cpp $(HEADERS)
	mkdir -p build
	$(CXX) $(STANDARD) $(WARNINGS) -g -O1 -fsanitize=address,undefined tests/engine_test.cpp engine.cpp -o $@

wasm: $(CLIENT)/engine-wasm.js

build/dijkstra.wasm: exports.cpp engine.cpp $(HEADERS) Makefile
	mkdir -p build
	$(EMXX) $(STANDARD) $(WARNINGS) -O3 -flto -fno-exceptions -fno-rtti exports.cpp engine.cpp -o $@ \
		--no-entry \
		-sSTANDALONE_WASM=1 \
		-sALLOW_MEMORY_GROWTH=1 \
		-sINITIAL_MEMORY=1MB \
		-sMAXIMUM_MEMORY=256MB \
		-sTOTAL_STACK=64KB

$(CLIENT)/engine-wasm.js: build/dijkstra.wasm dijkstra.hpp embed.mjs
	$(NODE) embed.mjs build/dijkstra.wasm dijkstra.hpp $(CLIENT)/engine-wasm.js $(CLIENT)/search-source.js

clean:
	rm -rf build
