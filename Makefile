.PHONY: build test demo grafico serve assets check clean

build:
	./bin/ara605 --version

test:
	node --test tests/*.test.ts

demo:
	./bin/ara605 demo

grafico:
	./bin/ara605 grafico assets/grafico.svg

serve:
	./bin/ara605 serve

assets:
	python3 tools/make_assets.py

check: test
	./bin/ara605 grafico /tmp/ara605-grafico-check.svg
	diff assets/grafico.svg /tmp/ara605-grafico-check.svg
	./bin/ara605 demo > /dev/null

clean:
	rm -rf node_modules dist
