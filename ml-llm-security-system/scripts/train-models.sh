#!/bin/sh
set -eu
cd "$(dirname "$0")/../ml-service/app"
export PREPROCESS_MODE=portable OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 MKL_NUM_THREADS=1
python3 train_model.py
python3 train_attack_type_model.py
python3 ../evaluation/paper_evaluation.py
