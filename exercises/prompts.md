# Exercise illustrations

All six sheets use built-in ImageGen with transparent backgrounds. For each generation, attach the same [style reference](style-reference.png) from the Pull day canvas. Each sheet has three columns and three rows. The exercise keys in `poseSheets` in `index.html` are in reading order. The last four cells of the core sheet are unused alternatives.

The app uses WebP copies at the original dimensions, encoded with `cwebp -m 6 -q 84 -alpha_q 64`. The dots are part of the artwork. The app adjusts contrast for the thumbnail and detail sizes and changes the highlight to match the workout. Check framing in both views after regenerating a sheet.

## Generation prompts

### pull.webp

```text
Create a square 3×3 sprite sheet for a workout app. The image I provided is your precise ART STYLE reference for the human. Reproduce the soft OPEN, SPARSE DOT CLOUD in that image. Draw nine different full-body exercises, each as a delicate cluster of little round ink dots suspended on a completely TRANSPARENT background. The drawing IS the dots. Zoomed in, every single mark must be a separate clean circular point of about 4–6 pixels diameter with empty space around it. Use airy cool dark slate points (#474658) and lighter gray points with vibrant PERIWINKLE (#8d7aff) points in the muscle areas specified. Show depth exclusively through spacing and color of points, scattered like a 3D body scan. No solid surface behind the dots. No checkerboard. No shading on individual dots, no grid, no visible lines or outlines, no mesh, no grain or noise, no photography. No metallic or realistic skin or visible clothing texture. An elegant abstract human silhouette with the smooth blank head, compact athletic build, and simple proportions of the reference. Stay light, minimal and graphic. No floor, no background ripples, no fade. Show complete head to toes and equipment made of dots. 
Layout: Exactly nine exercises in a perfectly even THREE by THREE invisible grid with equal gutters. Center each exercise including its equipment within the inner 82 percent of each square tile, with generous fully transparent margins all around it. No overlap, no crops, no text, no numbers, no labels or grid lines.
Precisely ordered grid, read left to right:
TOP ROW
1. Pull-up, straight rear view. Both hands wide gripping ONE horizontal pull-up bar, elbows bent outward, body hanging straight, both feet together, no support posts. Vivid lavender lats and upper back.
2. Barbell bent-over row, right-facing side three-quarter view, knees flexed, torso hinged forward almost horizontal, pulling one loaded barbell towards abdomen with both hands. Lavender back.
3. Cable face pull, side view facing right. Standing leaning slightly back, pulling the two ends of a short rope to the sides of his head, elbows high, a thin taut cable leading to a compact single upright pulley at the right. Lavender rear shoulders.
MIDDLE ROW
4. Standing barbell biceps curl, front three-quarter view, elbows by ribs and flexed holding ONE short straight barbell with plates across his upper abdomen. Lavender biceps.
5. Standing alternating dumbbell hammer curl, slight side three-quarter view. One dumbbell held upright near shoulder, other dumbbell down by thigh. Lavender biceps and forearms.
6. Seated cable row, side view on a low seat, legs out in front, both hands pulling horizontal cable to belly. Lavender back.
BOTTOM ROW
7. Lat pulldown seated viewed from behind, pulling wide-grip overhead cable bar to shoulders. Lavender back.
8. Standing dumbbell shrug viewed from behind with arms straight and a dumbbell on each side. Lavender traps.
9. Bent-over dumbbell reverse fly, front view, torso hinged low and arms open wide out to the sides, a small dumbbell in each hand. Lavender shoulders.
```

### push.webp

```text
Create a square 3×3 sprite sheet for a workout app. The image I provided is your precise ART STYLE reference for the human. Reproduce the soft OPEN, SPARSE DOT CLOUD in that image. Draw nine different full-body exercises, each as a delicate cluster of little round ink dots suspended on a completely TRANSPARENT background. The drawing IS the dots. Zoomed in, every single mark must be a separate clean circular point of about 4–6 pixels diameter with empty space around it. Use airy cool dark slate points (#474658) and lighter gray points with vibrant PERIWINKLE (#8d7aff) points in the muscle areas specified. Show depth exclusively through spacing and color of points, scattered like a 3D body scan. No solid surface behind the dots. No checkerboard. No shading on individual dots, no grid, no visible lines or outlines, no mesh, no grain or noise, no photography. No metallic or realistic skin or visible clothing texture. An elegant abstract human silhouette with the smooth blank head, compact athletic build, and simple proportions of the reference. Stay light, minimal and graphic. No floor, no background ripples, no fade. Show complete head to toes and equipment made of dots. 
Layout: Exactly nine exercises in a perfectly even THREE by THREE invisible grid with equal gutters. Center each exercise including its equipment within the inner 82 percent of each square tile, with generous fully transparent margins all around it. No overlap, no crops, no text, no numbers, no labels or grid lines.
Please keep the edges clean. Absolutely no stray dots between or around the figures. New sheet in exactly this order from left to right, top to bottom. Lavender means vibrant periwinkle coloured points. 
TOP ROW
1. Flat barbell bench press, lying on a flat bench in three-quarter view, feet on ground. One visible bar with two plates held high over chest. Lavender chest.
2. Incline dumbbell bench press seated on a tilted 45-degree bench, weight in each hand just above shoulders, middle of lift. Lavender upper chest.
3. Standing barbell overhead press, facing forward with one barbell overhead in both hands. Lavender shoulders.
MIDDLE ROW
4. Front view standing dumbbell lateral raise. Arms extended straight out to the sides, horizontal, one small dumbbell in each hand. Lavender deltoids.
5. Side view standing cable triceps pushdown, elbows close to sides, arms extended down, holding the rope near waist with cable leading upwards to a single vertical pulley post. Lavender triceps.
6. Standing cable chest fly, three-quarter front view, in a split stance between two cable lines stretching off diagonally to either side, handles coming together in front of chest. Lavender pectorals.
BOTTOM ROW
7. Bodyweight dip between two short parallel bars, knees curled back and feet off floor, elbows bent and pointing backwards, leaning forward. Lavender chest and triceps.
8. Skull crusher exercise, lying on a flat bench in side view, bent raised elbows, hands holding one short curved bar just above forehead. Lavender triceps.
9. Standard push-up side view, torso horizontal, elbows bent, only hands and toes touching ground. No equipment. Lavender chest.
```

### legs.webp

```text
Create a square 3×3 sprite sheet for a workout app. The image I provided is your precise ART STYLE reference for the human. Reproduce the soft OPEN, SPARSE DOT CLOUD in that image. Draw nine different full-body exercises, each as a delicate cluster of little round ink dots suspended on a completely TRANSPARENT background. The drawing IS the dots. Zoomed in, every single mark must be a separate clean circular point of about 4–6 pixels diameter with empty space around it. Use airy cool dark slate points (#474658) and lighter gray points with vibrant PERIWINKLE (#8d7aff) points in the muscle areas specified. Show depth exclusively through spacing and color of points, scattered like a 3D body scan. No solid surface behind the dots. No checkerboard. No shading on individual dots, no grid, no visible lines or outlines, no mesh, no grain or noise, no photography. No metallic or realistic skin or visible clothing texture. An elegant abstract human silhouette with the smooth blank head, compact athletic build, and simple proportions of the reference. Stay light, minimal and graphic. No floor, no background ripples, no fade. Show complete head to toes and equipment made of dots. 
Layout: Exactly nine exercises in a perfectly even THREE by THREE invisible grid with equal gutters. Center each exercise including its equipment within the inner 82 percent of each square tile, with generous fully transparent margins all around it. No overlap, no crops, no text, no numbers, no labels or grid lines.
Please keep the edges clean. Absolutely no stray dots between or around the figures. New sheet in exactly this order from left to right, top to bottom. Lavender means vibrant periwinkle coloured points. 
TOP ROW
1. Back squat, three-quarter front view. Barbell balanced behind head on upper back held in both hands, knees bent to 90 degree deep squat, feet apart planted. Lavender quads and glutes.
2. Romanian deadlift. Side three-quarter view, hinge at the hips with almost straight legs, long straight arms holding a single loaded barbell close to shins, torso angled down. Lavender hamstrings.
3. Seated leg press in a compact 45 degree sled machine, in profile. Back on seat and both feet pushing a footplate forward and upward, knees halfway extended. Lavender quads.
MIDDLE ROW
4. Prone leg curl on a bench machine, lying face-down, bent knees curling heels towards glutes with small weight roller behind ankles. Clear side view. Lavender hamstrings.
5. Standing barbell calf raise, straight legs, in rear view, on tiptoe with heels raised above a low platform, barbell across upper back. Lavender calves.
6. Conventional barbell deadlift, three-quarter front view at the start of a rep, crouched with knees bent, hands gripping one heavy barbell by shins, arms fully extended, chest up. Lavender glutes and hamstrings.
BOTTOM ROW
7. Dumbbell walking lunge, side view, long split stance and lowered rear knee, holding dumbbell on each side. Lavender quads.
8. Seated machine leg extension viewed from side, legs extended forward almost straight against a padded ankle roller. Lavender quads.
9. Barbell hip thrust from side, shoulders resting on a low bench, torso horizontal and knees bent, feet on ground. A loaded barbell across hips. Lavender glutes.
```

### dumbbells.webp

```text
Create a square 3×3 sprite sheet for a workout app. The image I provided is your precise ART STYLE reference for the human. Reproduce the soft OPEN, SPARSE DOT CLOUD in that image. Draw nine different full-body exercises, each as a delicate cluster of little round ink dots suspended on a completely TRANSPARENT background. The drawing IS the dots. Zoomed in, every single mark must be a separate clean circular point of about 4–6 pixels diameter with empty space around it. Use airy cool dark slate points (#474658) and lighter gray points with vibrant PERIWINKLE (#8d7aff) points in the muscle areas specified. Show depth exclusively through spacing and color of points, scattered like a 3D body scan. No solid surface behind the dots. No checkerboard. No shading on individual dots, no grid, no visible lines or outlines, no mesh, no grain or noise, no photography. No metallic or realistic skin or visible clothing texture. An elegant abstract human silhouette with the smooth blank head, compact athletic build, and simple proportions of the reference. Stay light, minimal and graphic. No floor, no background ripples, no fade. Show complete head to toes and equipment made of dots. 
Layout: Exactly nine exercises in a perfectly even THREE by THREE invisible grid with equal gutters. Center each exercise including its equipment within the inner 82 percent of each square tile, with generous fully transparent margins all around it. No overlap, no crops, no text, no numbers, no labels or grid lines.
Please keep the edges clean. Absolutely no stray dots between or around the figures. New sheet in exactly this order from left to right, top to bottom. Lavender means vibrant periwinkle coloured points. 
TOP ROW
1. Dumbbell floor press. Side three quarter view lying on back directly on floor, knees bent feet flat on ground, a pair of dumbbells held upward over chest. No bench. Lavender chest.
2. Standing overhead dumbbell shoulder press, front view, a separate small dumbbell in each hand held over head, arms extending upwards. Lavender shoulders.
3. One-arm dumbbell row, bent forward, one hand supported on front knee in split stance. Other arm pulls single heavy dumbbell to rib cage with elbow high. No bench. Lavender lats.
MIDDLE ROW
4. Standing dumbbell curl, front view, one dumbbell in EACH hand, palms facing upward, both elbows bent 90 degrees. Lavender biceps.
5. Standing overhead triceps extension, rear three-quarter view, both hands hold a SINGLE vertical dumbbell behind head, elbows pointing up. Lavender triceps.
6. Dumbbell pullover lying on back directly on floor, feet planted bent knees, arms extended beyond head holding one dumbbell in both hands. Lavender lats.
BOTTOM ROW
7. Goblet squat, three-quarter view, knees bent in deep squat, holding ONE heavy vertical dumbbell against chest with two hands. Lavender quads.
8. Dumbbell Romanian deadlift, side three-quarter view hip hinge torso leaning forward, legs almost straight, both hands holding separate dumbbells just below knees. Lavender hamstrings.
9. Dumbbell reverse lunge in profile, holding dumbbells on either side with straight arms, one foot stepped back with knee close to ground. Lavender quads.
```

### bodyweight.webp

```text
Create a square 3×3 sprite sheet for a workout app. The image I provided is your precise ART STYLE reference for the human. Reproduce the soft OPEN, SPARSE DOT CLOUD in that image. Draw nine different full-body exercises, each as a delicate cluster of little round ink dots suspended on a completely TRANSPARENT background. The drawing IS the dots. Zoomed in, every single mark must be a separate clean circular point of about 4–6 pixels diameter with empty space around it. Use airy cool dark slate points (#474658) and lighter gray points with vibrant PERIWINKLE (#8d7aff) points in the muscle areas specified. Show depth exclusively through spacing and color of points, scattered like a 3D body scan. No solid surface behind the dots. No checkerboard. No shading on individual dots, no grid, no visible lines or outlines, no mesh, no grain or noise, no photography. No metallic or realistic skin or visible clothing texture. An elegant abstract human silhouette with the smooth blank head, compact athletic build, and simple proportions of the reference. Stay light, minimal and graphic. No floor, no background ripples, no fade. Show complete head to toes and equipment made of dots. 
Layout: Exactly nine exercises in a perfectly even THREE by THREE invisible grid with equal gutters. Center each exercise including its equipment within the inner 82 percent of each square tile, with generous fully transparent margins all around it. No overlap, no crops, no text, no numbers, no labels or grid lines.
Please keep the edges clean. Absolutely no stray dots between or around the figures. New sheet in exactly this order from left to right, top to bottom. Lavender means vibrant periwinkle coloured points. 
Bodyweight training. NO benches, machines or weights except as specified for the last cell.
TOP ROW
1. Bodyweight squat, front three-quarter view knees deeply bent, feet planted apart and arms straight out in front at shoulder height, NO weights. Lavender quads.
2. Glute bridge, side view lying face up on floor, both arms along sides, knees bent and hips raised off ground. Lavender glutes.
3. Bodyweight reverse lunge, side view stepping back with rear knee close to ground and both hands on hips. No weights. Lavender quads.
MIDDLE ROW
4. Standing calf raise, straight-on back view, arms relaxed by sides, heels high, on tip toes. No equipment. Lavender calves.
5. Pike push-up, side view upside-down V shape, hands and toes on floor and hips raised high, bent elbows lowering head towards floor. Lavender shoulders.
6. Close-grip push-up seen from a low front three-quarter view. Hands narrowly spaced and elbows tucked by torso, chest just above ground, legs straight. Lavender triceps.
BOTTOM ROW
7. Superman exercise. Profile lying prone on stomach, arms outstretched forward with chest and straight legs slightly raised from floor. Lavender low back.
8. Dead bug exercise seen from side lying on back with raised right arm and left bent knee up, left arm extending back over head and right leg stretched forward hovering above ground. Lavender abdominal muscles.
9. Standing dumbbell calf raise, rear 3/4 view, one dumbbell in each hand at sides. High on tiptoes straight legs, heels lifted. Lavender calves.
```

### core.webp

```text
Create a square 3×3 sprite sheet for a workout app. The image I provided is your precise ART STYLE reference for the human. Reproduce the soft OPEN, SPARSE DOT CLOUD in that image. Draw nine different full-body exercises, each as a delicate cluster of little round ink dots suspended on a completely TRANSPARENT background. The drawing IS the dots. Zoomed in, every single mark must be a separate clean circular point of about 4–6 pixels diameter with empty space around it. Use airy cool dark slate points (#474658) and lighter gray points with vibrant PERIWINKLE (#8d7aff) points in the muscle areas specified. Show depth exclusively through spacing and color of points, scattered like a 3D body scan. No solid surface behind the dots. No checkerboard. No shading on individual dots, no grid, no visible lines or outlines, no mesh, no grain or noise, no photography. No metallic or realistic skin or visible clothing texture. An elegant abstract human silhouette with the smooth blank head, compact athletic build, and simple proportions of the reference. Stay light, minimal and graphic. No floor, no background ripples, no fade. Show complete head to toes and equipment made of dots. 
Layout: Exactly nine exercises in a perfectly even THREE by THREE invisible grid with equal gutters. Center each exercise including its equipment within the inner 82 percent of each square tile, with generous fully transparent margins all around it. No overlap, no crops, no text, no numbers, no labels or grid lines.
Please keep the edges clean. Absolutely no stray dots between or around the figures. New sheet in exactly this order from left to right, top to bottom. Lavender means vibrant periwinkle coloured points. 
TOP ROW – These first 3 poses are ALL belly DOWN on the ground, in direct top view from above, so that their backs and raised arms can be seen, head at top of frame, feet at bottom. NO equipment.
1. Prone reverse snow angel, face down, straight arms angled down and out to sides like an upside down V, hands near hips. Lavender shoulder blades.
2. Prone pull-down, face down, arms reaching in long Y above head, elbows just slightly bent. Lavender lats. 
3. Prone W raise, face down, arms in a clear W formation with elbows pulled back and bent at right angles, hands in the air either side of head. Lavender upper back and rear deltoids.
MIDDLE ROW
4. Hanging leg raise, profile, arms straight holding onto a single bar above head, torso vertical, both legs raised out straight horizontally in front of body. Lavender abs.
5. Kneeling cable crunch, side view facing cable tower at right, on both knees, spine curled forward, both hands holding rope ends beside head, cable reaching up toward pulley. Lavender abs.
6. Standing barbell row in rear three-quarter view. Bent-over, hinged at hips, barbell pulled towards belly, lavender back. 
BOTTOM ROW
7. Bodyweight squat viewed from side, arms out in front, lavender quads.
8. Standing barbell overhead press three-quarter back view. Lavender shoulders.
9. Rear view mid-pull-up on single wide overhead bar with elbows flexed, lavender back.
```
