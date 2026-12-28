convert generated*/exec-8fe* -quality 89 docs/h.webp
for i in {0..15};do convert generated*/exec-d9c* -crop 313x313+$((i%4*314))+$((i/4*314)) +repage -fuzz 6% -transparent black -resize 180 docs/$i.webp;done
for i in {0..5};do y=0;h=445;if ((i>=3));then y=445;h=579;fi
convert generated*/exec-6a3* -crop 512x$h+$((i%3*512))+$y +repage -bordercolor black -border 1 -alpha set -channel RGBA -fuzz 7% -fill none -draw 'color 0,0 floodfill' -trim +repage docs/p$i.webp;done
identify docs/p*
convert docs/p4.webp -gravity West -crop 72%x100%+0+0 +repage docs/p4.webp
convert generated*/exec-930* -crop 2x2@ +repage -quality 87 docs/r%d.webp
convert generated*/exec-ea* -crop 3x3@ +repage -bordercolor black -border 1 -alpha set -channel RGBA -fuzz 5% -fill none -draw 'color 0,0 floodfill' -resize 320 -scene 16 docs/%d.webp
for i in {0..5}; do
  y=0; height=478
  if ((i>=3)); then y=478; height=546; fi
  convert generated_images/exec-eb528* -crop 512x$height+$((i%3*512))+$y +repage -bordercolor black -border 1 -alpha set -channel RGBA -fuzz 6% -fill none -draw 'color 0,0 floodfill' -trim +repage docs/$((25+i)).webp
done
convert generated_images/exec-dc04* -quality 88 docs/intake.webp
convert generated_images/exec-be03* -crop 3x1@ +repage -resize 260 -quality 91 docs/role%d.webp
convert generated_images/exec-2e19* -crop 2x2@ +repage -shave 5x5 -quality 91 -scene 1 docs/ward%d.webp
mv docs/ward4.webp docs/curios.webp
convert generated_images/exec-2235* -crop 2x2@ +repage -shave 5x5 -quality 91 docs/arena%d.webp
mv docs/arena3.webp docs/archive.webp
convert generated_images/exec-ce92* -crop 3x3@ +repage -bordercolor black -border 1 -alpha set -channel RGBA -fuzz 6% -fill none -draw 'color 0,0 floodfill' -trim +repage -resize 390x480 -scene 31 docs/%d.webp
convert generated_images/exec-c8f2* -crop 3x1@ +repage -bordercolor black -border 1 -alpha set -channel RGBA -fuzz 6% -fill none -draw 'color 0,0 floodfill' -trim +repage -resize 660 -quality 90 -scene 6 docs/p%d.webp
convert generated_images/exec-c8f2* -crop 648x724+0+0 +repage -bordercolor black -border 1 -alpha set -channel RGBA -fuzz 6% -fill none -draw 'color 0,0 floodfill' -trim +repage -quality 90 docs/p6.webp
convert generated_images/exec-c8f2* -crop 792x724+656+0 +repage -bordercolor black -border 1 -alpha set -channel RGBA -fuzz 6% -fill none -draw 'color 0,0 floodfill' -trim +repage -resize 660 -quality 90 docs/p7.webp
convert generated_images/exec-e6ab* -quality 89 docs/infirmary.webp
convert generated_images/exec-9e2c* -quality 89 docs/infirmary-mobile.webp
convert generated_images/exec-c654* -bordercolor black -border 1 -alpha set -channel RGBA -fuzz 6% -fill none -draw 'color 0,0 floodfill' -trim +repage -resize x810 -quality 92 docs/medicine.webp
convert generated_images/exec-2c0b* -quality 90 docs/lift-tall.webp
convert generated_images/exec-d833* -quality 90 docs/lift-wide.webp
convert generated_images/exec-4b9b* -crop 3x2@ +repage -bordercolor black -border 1 -alpha set -channel RGBA -fuzz 6% -fill none -draw 'color 0,0 floodfill' -trim +repage -resize 420x480 -quality 91 docs/prop%d.webp
mv docs/prop3.webp docs/fusebox.webp
mv docs/prop4.webp docs/brass.webp
mv docs/prop5.webp docs/callbell.webp
convert docs/brass.webp -crop 350x350+0+0 +repage docs/brass.webp
