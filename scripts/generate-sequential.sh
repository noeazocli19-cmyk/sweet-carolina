#!/usr/bin/env bash
# Génération séquentielle (limite de débit de l'API) avec nouvelle tentative.
OUT=/tmp/gen/raw; mkdir -p "$OUT"
STYLE="studio product photography, deep black background, glossy black reflective surface, soft cinematic rim light, elegant luxury perfume advertising, photorealistic, centered composition, no text, no label, no logo, no writing"
JOBS=(
"m-394|1024x1024|A rugged dark steel-blue perfume bottle with midnight blue liquid, raw brushed gunmetal cap, cold blue moonlight"
"m-3140|1024x1024|A square faceted turquoise glass perfume bottle with aqua teal liquid, silver cap, Mediterranean fresh mood"
"m-3147|1024x1024|A dark flask-shaped perfume bottle with black glass and golden nectar amber liquid, dark gold cap"
"m-3150|1024x1024|A cylindrical green-tinted glass perfume bottle with deep forest green liquid, matte green cap"
"m-3155|1024x1024|A frosted unisex minimalist white glass perfume bottle with pale yellow liquid, silver spray cap, clean minimal look"
"m-3157|1024x1024|A copper-toned glass perfume bottle with warm caramel amber liquid, copper cap, soft peach light"
"m-001|1024x1024|A rose gold rectangular perfume bottle with golden liquid, polished rose gold cap, pink champagne reflections"
"m-094|1024x1024|A silver frosted glass perfume bottle with icy pale blue liquid, chrome cap, cold crisp light"
"m-fr49|1024x1024|A classic beveled rectangular perfume bottle of cobalt blue glass with deep blue liquid, black magnetic cap"
"mini-half-dozen|1024x1024|Six small 3ml glass spray vials of perfume arranged in a neat row, each with a different pastel liquid color, tiny silver caps, black background"
"mini-dozen|1024x1024|Twelve small 3ml glass spray vials of perfume in an elegant black gift box with rose pink satin lining"
"mini-category|1024x1024|A cluster of small travel-size 3ml perfume spray vials with rose gold caps, soft pink bokeh, black background"
"cat-femme|1024x1024|A feminine round glass perfume bottle with blush pink liquid, gold sphere cap, delicate rose petals on a black glossy surface"
"cat-mixte|1024x1024|Two minimalist unisex perfume bottles side by side, one frosted white glass one smoked grey glass, with pale liquid, balanced symmetry"
"cat-homme|1024x1024|A bold masculine black glass perfume bottle with dark amber liquid and gold details, deep navy background with gold light"
"bg-men|1344x768|Empty luxury studio scene, deep midnight navy blue background with elegant golden light streaks and a glossy black stone podium, no bottle, cinematic wide composition"
"bg-flash|1344x768|Abstract luxury background of soft rose champagne smoke and light ribbons flowing over deep black, glossy reflections, no objects, no bottle"
)
for job in "${JOBS[@]}"; do
  IFS="|" read -r n s p <<< "$job"
  [ -s "$OUT/$n.png" ] && { echo "skip $n"; continue; }
  for attempt in 1 2 3 4 5 6; do
    if z-ai image -p "$p, $STYLE" -o "$OUT/$n.png" -s "$s" >/dev/null 2>&1; then echo "ok $n"; break; fi
    echo "retry $n ($attempt)"; sleep $((45 * attempt))
  done
  sleep 20
done
echo "ALL DONE"
