
export enum AppSection {
  CAROUSELS = 'CAROUSELS',
  CONFIG = 'CONFIG',
}

export type Theme = 'dark' | 'light';

export type CarouselView = 'GALLERY' | 'EDITOR';

export enum ModelType {
  NANO_BANANA = 'gemini-2.5-flash-image',
  NANO_BANANA_PRO = 'gemini-3-pro-image-preview',
}

export enum AspectRatio {
  AUTO = 'Auto',
  SQUARE = '1:1',
  STANDARD = '4:3',
  LANDSCAPE = '16:9',
  CINEMA = '21:9',
  LARGE_FORMAT = '5:4',
  PHOTO = '3:2',
  INVERTED_PHOTO = '2:3',
  PORTRAIT = '9:16',
  VERTICAL = '3:4',
  TALL = '4:5',
}

export enum Resolution {
  R1K = '1K',
  R2K = '2K',
  R4K = '4K',
}

export interface GeneratedImage {
  id: string;
  url: string;
  prompt: string;
  model: string; // ModelType
  aspectRatio: AspectRatio;
  resolution?: Resolution;
  usedFormatId?: string;
  usedBrandBookId?: string;
  status: 'loading' | 'success' | 'error' | 'upscaling';
  sourceAssets?: UploadedImage[];
}

export interface UploadedImage {
  id: string;
  file: File;
  previewUrl: string;
}

// Carousel Types
export interface CarouselImageSettings {
    x: number;
    y: number;
    scale: number;
    rotation: number;
    // Adjustments
    brightness?: number; // 100 default
    contrast?: number;   // 100 default
    saturate?: number;   // 100 default
    blur?: number;       // 0 default
    grain?: number;      // 0 default
}

export interface CarouselConfig {
  backgroundColor: string; // Plate background
  textAreaColor: string; // The blue box
  textColor: string;
  handle: string; // @username
  
  // Dimensions
  width?: number;
  height?: number;
  
  // Typography
  titleFont: string;
  bodyFont: string;
  titleSize: number;
  bodySize: number;
  
  // Advanced Typography
  titleWeight: string; // '300', '400', '700', etc.
  bodyWeight: string;
  titleLineHeight: number; // 1.0 - 2.0
  bodyLineHeight: number;
  titleSpacing: string; // '0em', '-0.05em', '0.2em'
  bodySpacing: string;
  titleTransform: string; // 'none', 'uppercase', 'lowercase'
  bodyTransform: string;

  // Pattern Layer
  patternType: 'none' | 'grid' | 'dots' | 'cross' | 'diagonal' | 'waves' | 'checker' | 'noise' | 'stars' | 'hearts';
  patternColor: string;
  patternOpacity: number; // 0.0 - 1.0
  patternScale: number; // 0.5 - 3.0
}

export interface CarouselSlide {
  id: string;
  title: string;
  body: string;
  image?: string; // Data URL
  imageSettings?: CarouselImageSettings;
  config?: CarouselConfig; // Per-slide configuration
}

export interface CreateConfig {
  systemPrompt?: string;
  initialImages?: string[]; // Array of Base64 Data URLs
  defaultModel?: ModelType;
  defaultAspectRatio?: AspectRatio;
  defaultResolution?: Resolution;
}

export interface FormatPreset {
    id: string;
    name: string;
    description: string;
    config: CreateConfig;
}

export type BrandBookIcon = 'book' | 'star' | 'zap' | 'diamond' | 'cube' | 'eye' | 'heart' | 'fire';

export interface BrandBook {
  id: string;
  name: string;
  content: string;
  lastModified: number;
  generatedBriefs?: string[]; // Cached array of data URLs
  icon?: BrandBookIcon;
}

// Node Orchestrator Types - (Types kept for potential future use or safe removal later, but removed from AppSection)
export type NodeType = 'INPUT' | 'LLM' | 'OUTPUT';

export interface NodeData {
  label: string;
  value?: string;
  systemPrompt?: string;
  model?: string;
  status?: 'running' | 'success' | 'error';
}

export interface NodeItem {
  id: string;
  type: NodeType;
  x: number;
  y: number;
  data: NodeData;
}

export interface Edge {
  id: string;
  source: string;
  target: string;
}

export const DEFAULT_CONFIG_TEXT = `Brand Identity Brief: "Organic Play" Aesthetic
1. Brand Essence & Mood
This visual identity is built on the concepts of gentle playfulness, organic warmth, and handcrafted care. It is designed to appeal to modern parents who value sustainability, "Scandi-boho" aesthetics, and high-quality children’s goods.
Keywords: Earthy, Soft, Hand-drawn, Collaged, Whimsical, Eco-conscious, Approachable.
2. Color Palette
The palette is muted and nature-inspired. Avoid neon, primary, or highly saturated colors. The look relies on the interplay between cool muted greens and warm earthy neutrals.
Primary Colors:
Sage Teal: (The main background color). A dusty, medium-tone blue-green.
Visual ref: The background of the bottom-left and top-right posts.
Approx Hex: #7DAEB1
Oatmeal / Sand: (The secondary background/shape color). A warm, light beige used for organic "blob" shapes.
Visual ref: The background of the top-middle post.
Approx Hex: #EFE3D4
Accent Colors:
Terracotta Clay: (Used for leaf elements and buttons). A muted, warm reddish-brown.
Visual ref: The "Trend Today" button and leaf graphics.
Approx Hex: #C69C83
Paper White: Used for stickers, text bubbles, and dashed outlines to create contrast against the Sage and Oatmeal.
Approx Hex: #FFFFFF
Charcoal: Used for text. Never use pure black (#000000). Use a dark, warm grey.
Approx Hex: #333333
3. Typography
The typography mixes a "hand-lettered" feel with clean legibility to reinforce the "handcrafted" aesthetic.
Headline Font (The "Marker" Font):
Style: Rounded, handwritten sans-serif. It should look like it was written with a thick felt-tip marker.
Usage: Main headers ("Newest For Sale," "Discount Today").
Characteristics: Slightly irregular baseline, rounded terminals, approachable.
Similar Fonts: Fredoka One, Balsamiq Sans, Sniglet.
Body Copy Font:
Style: Clean, geometric sans-serif.
Usage: Date stamps, prices, "Link in Bio," and descriptive paragraph text.
Characteristics: High readability, neutral weight.
Similar Fonts: Montserrat, Lato, Quicksand.
4. Graphic Elements & Motifs
This identity relies heavily on specific "stickers" and shapes that mimic a digital scrapbook or paper collage.
A. Organic Shapes (The "Blobs")
Rule: Never use sharp rectangles or squares for text containers or image frames.
Execution: Use fluid, amorphous shapes. They should look like spilled milk or smooth river stones.
Layering: These shapes are often layered behind the subject or used to hold the headline text.
B. The "Stitch" Line
Rule: Vital for the "craft" look.
Execution: Use a dashed stroke (dotted line) offset slightly inside the white organic shapes. It should look like sewing stitching.
Color: Usually Terracotta or Sage (depending on contrast).
C. Botanical Paper Cut-outs
Style: Flat, simple leaf shapes that look like they were cut out of construction paper.
Detailing: They often have simple line work drawn on top (veins) in a lighter or darker shade of the same color.
Placement: Use these to frame corners or "tuck" behind photos. They act as directional cues.
D. Decorative Dots
Execution: Small clusters of 3 to 6 dots (stippling) placed in empty negative space.
Purpose: Adds texture without clutter.
5. Photography Direction
The imagery must feel candid and natural to match the organic graphic elements.
Subject Matter: Children (babies/toddlers) playing, eating, or exploring. Product shots (clothing/toys) should be in use.
Lighting: Soft, diffused natural light. No harsh flash shadows.
Masking: Photos are rarely square. They are masked into circles, arches, or organic blobs.
Note: The subject often "breaks the frame" slightly (e.g., a head or hand overlapping the edge of the shape) to add depth.
Color Grading: Warm up the photos slightly. Desaturate neon colors in the environment to match the brand palette.
6. Layout & Composition Guidelines
The layout uses a "Digital Collage" technique.
Background: Start with the solid Sage Teal or Oatmeal base.
Middle Ground: Place a large Organic Blob in a contrasting color (White or Oatmeal).
The Stitch: Apply the dashed line effect to the Organic Blob.
Imagery: Place the photo. Mask it into a circle or soft shape.
Foreground: Add the Headline text (handwritten font). Add Botanical Cut-outs in the corners.
The "Sticker": Prices or CTA buttons (like "50% Off") should look like a separate sticker element—a rounded shape with a drop shadow or distinct border.
7. Do's and Don'ts
DO use lowercase or Title Case for headers to keep it friendly.
DO leave "breathing room" (negative space). Do not overcrowd the collage.
DO use the leaf elements to point toward the focal point (the child or the text).
DON'T use sharp corners or 90-degree angles.
DON'T use serif fonts (like Times New Roman) or elegant scripts.
DON'T use gradients. Stick to flat, solid colors for the graphics.
`;

export const DEFAULT_TECH_AESTHETICS_TEXT = `Brand Identity Brief: Urban Acid Green
Visual Style Archetype: Neo-Brutalist / Digital Streetwear / Urban Industrial
Core Keywords: Hype, Urgent, Raw, Collage, High-Contrast, Glitch.
1. The Color Palette
The brand relies on a strict, high-contrast tri-color scheme. There are no gradients; colors are solid, flat, and aggressive.
Primary Accent: Cyber Acid Green
Usage: Backgrounds, torn paper effects, sticker overlays, CTA buttons, and highlighted text. This is the visual anchor.
Approximate Hex: #00FF00 or #39FF14 (High saturation is key).
Base: Void Black
Usage: Primary background for text, negative space, and deep shadows in photography.
Approximate Hex: #000000 or #0F0F0F.
Contrast: Stark White
Usage: Primary typography, barcodes, distinct graphic lines/grids.
Approximate Hex: #FFFFFF.
2. Typography System
The typography is loud, distinct, and treats text as a graphic element rather than just information.
Headline Font (The "Shout"):
Style: Ultra-Bold / Black Sans Serif. Wide or Extended stance.
References: Druk Wide, Monument Extended, Helvetica Now Display (Black), or Akzidenz-Grotesk.
Treatment:
Stacking: Repeating words vertically (e.g., "DISCOUNT DISCOUNT DISCOUNT").
Outlining: Using stroke-only text (transparent fill with white outline) layered over solid text.
Cropping: Allowing text to bleed off the edge of the canvas.
Secondary/Detail Font (The "Data"):
Style: Monospace / Typewriter.
References: Space Mono, Courier New, Roboto Mono.
Usage: Dates ("20/06"), descriptive tiny text, "Link in Bio," and descriptive paragraph text.
3. Graphic Elements & Textures (The Toolkit)
The "soul" of this style is the layering of digital UI elements over analog textures.
The "Torn Paper" Effect (Décollage):
Every composition must feature a ripped paper edge aesthetic.
The Green accent color often acts as the "layer underneath" a ripped black-and-white photo, or vice versa.
Edges should be rough, white-fibered, and irregular.
Industrial Markers:
Use of Barcodes and QR Code aesthetics as decorative elements.
Grid lines (thin white lines) to create structure in the background.
Crosshairs (+) and directional arrows located in corners.
"Sticker" Shapes: Oval or pill-shaped containers for CTAs (e.g., "Link in Bio", "S-XXL").
Glitch/Grunge:
Subtle noise/grain overlays on the solid colors to prevent them from looking too "vector" or plastic.
4. Photography Direction
The imagery must tell a story of urban anonymity and grit.
Subject Matter: Streetwear, hoodies, urban exploration, concrete environments, graffiti walls, metal shutters.
Posing: Models often facing away, faces obscured by shadows or hoodies, or "headless" outfit detail shots.
Editing Style:
Desaturated: Photos should be heavily desaturated (almost B&W) or cool-toned to pop against the Acid Green.
High Contrast: Deep blacks and blown-out highlights.
Flash Photography: Harsh, direct flash aesthetic (vignetting around the edges) is preferred over soft natural light.
5. Composition & Layout Rules
Layering Hierarchy:
Bottom: Grid / Black Background.
Middle: Photography (often masked with torn edges).
Top: Typography (Massive headers) + Green graphic accents.
The "Rule of Thirds" Breaker: Don't be afraid to cover the subject's face with text.
Asymmetry: Layouts should feel chaotic but balanced. If text is heavy on the left, balance it with a green torn paper block on the right.
Repetition: Repeat key phrases. If the post is about a release, the word "RELEASE" should appear at least 3 times in the background.
6. Social Media Specifics (Stories & Posts)
Swipe Indicators: Always include "Swipe Up" or arrows at the bottom center.
Date Stamping: Treat the post like a documented file. Always include the date (e.g., "Article Updated 20/06") in a monospace font in the corner.
Brand Tag: A pill-shaped "BRANDNAME" sticker should appear in the top left or center of the compositions
`;

export const DEFAULT_MADAGASCAR_TEXT = `Brand Identity Brief (Instagram Stories Only)

Brand: Madagascar (Pet Store / Zooshop)

Scope: This system is adapted to produce only Instagram Stories (9:16) in a consistent style based on the reference.


---

1) Format, Canvas, and Safe Zones

1.1 Story Format

Canvas: 1080 × 1920 px (9:16)

Export: PNG (preferred) or JPG 85–90%


1.2 Safe Zones (non-negotiable)

Instagram UI covers parts of Stories. Keep critical content inside:

Top safe zone: 220 px from top (avoid username/time UI)

Bottom safe zone: 320 px from bottom (avoid reply field / CTA)

Side safe zone: 90 px from left and right


Rule: Headlines, prices, promo dates, and CTAs must sit within this safe area.

1.3 Grid

Use a 12-column grid inside safe width (1080 - 2×90 = 900 px).

Keep layout “poster-like”: large headline block + hero image + one CTA.



---

2) Visual DNA (Story Version)

This Story style must always include:

1. Deep blue background with subtle gradient + abstract curve lines


2. Bold headline (short) with 1–3 highlighted words in orange chips


3. Hero cutout (pet / product cluster / pet+owner) with soft shadow


4. Floating pet-shape confetti (bones/paws/treats) for motion + brand stamp


5. A clear CTA chip (“Swipe / DM / Shop”) placed above bottom safe zone



If any Story lacks these, it won’t read as part of the system.


---

3) Color System (same palette, Story rules)

3.1 Blues (dominant)

Deep: #0B2E6F

Core: #1247A8

Bright: #1D62D6


Story rule: backgrounds must be 80% blue.

3.2 Accents

Bone Orange: #FF8A2A

Golden Highlight: #FFC44D

Cream: #FFF3E2

White: #FFFFFF


Story rule: accents are sparks—use orange mostly for chips and floating elements, not large blocks.


---

4) Typography (Story-optimized)

4.1 Font Recommendations

Headlines: Montserrat ExtraBold (or Manrope ExtraBold)

Body: Montserrat Medium / Inter Regular


4.2 Type Sizes for 1080×1920

H1: 96–140 px (ExtraBold)

H2: 46–66 px (Bold/Medium)

Body: 32–42 px

Micro labels: 22–28 px


4.3 Story Headline Rules

Max 6–8 words.

Prefer 2–4 lines stacked.

Highlight 1–3 words with orange chips.

Always left-align unless it’s a centered “poster” promo.



---

5) Key Components (must be reusable)

5.1 Highlight Chips (Orange Tags)

Rounded rect radius: 18–26 px

Padding: 14–18 px vertical, 22–28 px horizontal

Text color: white or deep blue (whichever contrasts best)


5.2 Info Cards (White Overlays)

Used for: tip text, “from X ₽”, promo dates, benefits.

Radius: 22–28 px

Shadow: blue-tinted, soft (opacity 15–25%)

Keep text to 3–8 words max per card


5.3 CTA Chip (Story-specific)

Always placed above bottom safe zone. Examples:

“Swipe up / Link in bio”

“DM us ‘MAD’ for подбор”

“Tap to shop”

“Ask for your breed size”


CTA styling:

Fill: orange or white

Radius: 26–32 px

Height: 72–92 px

Include a simple arrow icon if desired


5.4 Floating Pet Elements (Confetti)

Count: 8–16 per Story (more space than feed)

Scale: 70–220 px

Blur depth: 20–30% blurred elements (Gaussian 6–14)

Keep off faces + headline area



---

6) Photography & Cutout Rules (Story edition)

6.1 Hero Subjects

Pet face (close-up, friendly)

Pet + owner (warm)

Product cluster (treats, kibble, toys)

Grooming scenes (towel texture optional)


6.2 Cutout Treatment

Edge feather: 0.5–1.5 px

Shadow: Y 14–26 px, blur 30–55 px, opacity 18–30%

Optional rim light: 1–2 px inner glow in light blue at 10–18%


6.3 Cropping for Stories

Hero can overflow the safe width slightly, but faces must remain inside safe zones.

Avoid cutting off snouts/eyes.

If pet is centered, keep head in top-middle safe region, not near top UI.



---

7) Story Layout System (Only 9:16 Templates)

Build a template pack with 8 core Story layouts. Rotate them to avoid repetition.

Template S1: Headline Top + Hero Center (Classic)

Logo small top-left

Headline block top-left (within safe zone)

Large hero cutout center/bottom

CTA chip near bottom center/left

Confetti across frame


Template S2: Split Poster (Text Left, Hero Right)

Headline on left stacked

Hero on right (slightly larger)

1–2 info cards near hero

CTA bottom-left


Template S3: Big Promo Number

Huge “-20%” or “SALE” center

Orange chip with dates

Product cluster bottom

CTA centered above bottom safe zone


Template S4: Tip Card Story

Headline: “Quick tip”

Large white card with 2–3 bullet points (max 30–40 words total)

Small pet cutout peeking from bottom corner

CTA: “Save this” / “DM for help”


Template S5: Product Spotlight (1 Product, 3 Benefits)

Product hero center

Three small benefit chips stacked

Price chip

CTA: “Tap to shop”


Template S6: New Arrivals / Drop

Headline: “New in”

3 product cutouts (small row)

One large pet face as background hero

CTA: “Ask what fits your pet”


Template S7: Before/After Grooming

Two-image panel or two cutouts

Headline: “Glow up time!”

One tip card

CTA: “Book / DM”


Template S8: Community / Adoption Support

Warm pet photo with blue overlay

Headline: “Home for everyone”

Info card: “How to help”

CTA: “Share this”


Rule: every Story must be buildable from one of these templates.


---

8) Story Copy Rules (short + punchy)

8.1 Headline Patterns (adaptable to Russian)

“Snack time!”

“Small care, big results!”

“Your pet deserves the best!”

“Time to shine!”

“New in today!”


8.2 Limits

Headline: <= 8 words

Supporting line: 1 short sentence

Total text per Story: ideally <= 30 words (excluding product names/prices)



---

9) Motion (optional, recommended for Stories)

If animating:

Confetti elements drift slowly (2–6s loop)

Headline fades + slides 12–20 px

Highlight chips pop 95% → 100% in 150 ms

CTA pulses subtly once every 4–6 seconds


Keep motion calm and premium (no cartoon bounce spam).


---

10) Quality Control Checklist (Stories)

Before publishing, confirm:

All critical content inside safe zones (top 220 / bottom 320 / sides 90).

Blue background dominates, accents are controlled.

Headline is big, clear, and has 1–3 highlighted words.

Hero cutout has clean edge + soft shadow.

Confetti elements present and not blocking face/text.

One clear CTA chip present.



---

11) One-Paragraph “Recipe” (Stories-only)

> Create a 1080×1920 deep-blue Story with subtle gradient and wave lines. Place a bold, short headline inside the safe zone, highlighting 1–3 key words with rounded orange chips. Add a large cutout pet/product hero with soft shadow and optional white info cards for details. Scatter 8–16 floating bone/paw/treat elements at varied sizes and blur levels for depth. Finish with a strong CTA chip above the bottom safe zones.
`;
