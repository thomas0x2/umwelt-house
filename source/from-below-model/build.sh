#!/bin/sh
# Bundles the 3D model of from-below.html. Run it from this folder.
npm install --no-save --no-package-lock three@0.185.1 esbuild
npx esbuild main.js --bundle --minify --format=iife --legal-comments=eof --outfile=../../assets/from-below/model/model.js
