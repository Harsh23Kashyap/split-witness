# Split Witness

[Study website](https://harsh23kashyap.github.io/split-witness/)

An allocation review desk for non-additive preferences. Inspect two bundles, compare four objectives, move items and retain an exact agent-specific hypothetical removal certificate.

The project follows Definition 10 of [Discrepancy Beyond Additive Functions with Applications to Fair Division](https://arxiv.org/abs/2509.09252v2), Hollender, Manurangsi, Meka and Suksompong (2025). It is a finite computational application, not an implementation of the paper's existence proof or a solution to its open efficient-algorithm question.

Read [FINDINGS.md](FINDINGS.md) for the strong-control losses as well as gains, and [PROTOCOL.md](PROTOCOL.md) for the frozen study.

## Reproduce

C++20 compiler, Python 3 and Node 22+. No package installation, GPU or paid service is required. Preserve first results by using a separate checkout for fresh runs.

```sh
mkdir -p build
c++ -std=c++20 -O2 -Wall -Wextra study/run.cpp -o build/split-witness
build/split-witness data/native-input.txt results/new.csv results/new-steps.csv
python3 study/check.py
python3 study/check_generation.py
python3 study/check_seals.py
node study/check_site.mjs
```

`study/check.py` independently checks the preserved first results by direct residual-subset enumeration. `study/analyze.py` generates website projections from those results. `study/prepare.py` regenerates authored inputs; only run it in a reproduction checkout. Serve `website/` over HTTP to use the static application.

All preferences are authored; no real people or resource-allocation decisions are involved. Removing items in a certificate is hypothetical and agent-specific. A low removal count does not imply high welfare. Original PDFs are not redistributed; source links and paper attribution remain. No author endorsement is implied.
