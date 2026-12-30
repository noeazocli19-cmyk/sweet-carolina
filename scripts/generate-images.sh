#!/usr/bin/env bash
# Génère les visuels d'illustration (non photographies de produits) via z-ai image.
# Sortie brute : /tmp/gen/raw  ->  à compresser en WebP ensuite (scripts/optimize-images.py)
set -u
OUT="${1:-/tmp/gen/raw}"
mkdir -p "$OUT"

STYLE="studio product photography, deep black background, glossy black reflective surface, soft cinematic rim light, elegant luxury perfume advertising, photorealistic, centered composition, no text, no label, no logo, no writing"

gen() { # name size prompt
  local name="$1" size="$2" prompt="$3"
  if [ -s "$OUT/$name.png" ]; then echo "skip $name"; return; fi
  z-ai image -p "$prompt, $STYLE" -o "$OUT/$name.png" -s "$size" >/dev/null 2>&1 \
    && echo "ok   $name" || echo "FAIL $name"
}
export -f gen
export OUT STYLE

JOBS=(
"hero-fallback|864x1152|A tall elegant glass perfume bottle filled with rose pink liquid, gold cap, black glass background, soft rose champagne glow and light rays behind, dreamy depth"
"m-301|1024x1024|A rectangular luxury perfume bottle made of brushed gold metal with amber liquid visible through a glass window, heavy metallic gold cap"
"m-302|1024x1024|A tall rounded navy blue glass perfume bottle with deep ocean blue liquid, silver cap, aquatic fresh mood"
"m-304|1024x1024|A sleek dark rectangular glass perfume bottle with warm amber liquid, brushed bronze cap, intimate warm light"
"m-320|1024x1024|A smoky black glass perfume bottle with gradient dark grey-to-charcoal liquid, matte black cap, mysterious night mood"
"m-322|1024x1024|A minimalist flat orange-tinted glass perfume bottle with earthy terracotta amber liquid, simple brushed metal cap, warm orange glow"
"m-333|1024x1024|A black lacquered perfume bottle with a thick gold ring collar and dark coffee-brown liquid"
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

printf "%s\n" "${JOBS[@]}" | xargs -P 2 -I{} bash -c 'IFS="|" read -r n s p <<< "{}"; gen "$n" "$s" "$p"'
echo "DONE"
