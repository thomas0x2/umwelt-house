#!/bin/sh
# Bundles the scrolling 3D space of from-below.html. Run it from this folder.
npm install --no-save --no-package-lock three@0.185.1 esbuild
npx esbuild main.js --bundle --minify --format=iife --legal-comments=eof --outfile=../../assets/from-below/space.js
