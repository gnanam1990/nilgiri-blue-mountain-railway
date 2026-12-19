set -e
g++ -std=c++20 -march=native -O3 -ffast-math -fno-strict-aliasing -fopenmp capture/render.cpp -o work/render
