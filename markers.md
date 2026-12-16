# Choosing the Winter Forge markers

Use the [three-sheet PDF](public/cards.pdf) at actual size with the matching app build. The grayscale picture helps players identify a tool. The surrounding irregular texture gives the camera many distinct details across the square. The thin black perimeter makes measuring easy. Neighboring black frames touch so one cut separates them.

## What the tracker uses

[Google’s Augmented Images guide](https://developers.google.com/ar/develop/augmented-images) describes detection using grayscale features, recommends unique detail and warns about repetitive geometry and sparse line art. It calls for at least 300 × 300 pixels, a flat surface, and at least 25% camera-frame coverage for initial detection. Providing the physical width improves detection. Neither concentric rings nor a prescribed white margin are required by that guidance.

Each reference is 576 × 576 pixels. The game supplies the full black-edged image width of 0.1016 m to WebXR. There is no extra paper border on the finished markers. Changing print scale without changing the reference width can distort estimated distances and contact timing.

## Pattern comparison

I built one database per design with Google's [arcoreimg](https://developers.google.com/ar/develop/augmented-images/arcoreimg) 1.2 and ran eval-db. The recommended minimum is 75. All six textured sets scored 100 for every image. In both plain sets the crucible lacked enough keypoints to enter the database. Individual eval-img scores for the other eight ranged from 0 to 50 on white and 0 to 75 with rings on white.

To compare designs that tied, I measured feature matches in synthetic camera views. Higher counts indicate more usable correspondences in this particular simulation. They do not predict ARCore success rates.

| Design | Median correct matches at 96 px | 144 px | 216 px | 300 px |
|---|---:|---:|---:|---:|
| Original texture and double rings | 19.5 | 62 | 96 | 140 |
| Icon on white | 14 | 47.5 | 86.5 | 138.5 |
| Icon and rings on white | 12 | 43 | 70.5 | 117.5 |
| **Larger icon without rings (printed)** | 24 | 69.5 | 101.5 | 154.5 |
| Smaller icon without rings | 27 | 70.5 | 104 | 154 |
| Texture alone with outer frame | 21.5 | 70.5 | 99.5 | 159 |
| Original with lower texture contrast | 23 | 60 | 92.5 | 136.5 |
| Original without outer frame | 22 | 60.5 | 92 | 136 |

The larger ringless icon gives players a clearer picture while retaining nearly the same matches as the smaller one at 144–300 px. The artwork box grew from 172 to 232 pixels across. The white disk occupies about 16.5% of the square, leaving 83.5% for texture and frame. The smaller icon did better at 96 px. The outer frame helps with cutting.

**Where do the matches come from?** In the larger ringless design, 19,238 of 19,324 correct matches across 216 synthetic views were centered outside the white disk. A feature samples a neighborhood that can cross the disk boundary. This counts feature locations in ORB, not ARCore's internal weights. The texture-only database also scored 100 throughout, whereas the plain icons failed as a set. Together these tests support keeping a distinct texture on each card. The app uses the index of the matched reference to select the object. It never has to infer that a drawing depicts a lighter.

Each column covers 54 views per design across nine markers, rotations of 11°, 67° and 158°, and two perspectives (square and a trapezoid 70% as tall with a 79% top edge). OpenCV 5.1 ORB used up to 600 features, edge threshold 12 and FAST threshold 14. The reference bank contained all nine images resized to 288 pixels. Each scene used Gaussian smoothing before projection and 0.85 px blur afterward. I matched by Hamming distance, kept nearest matches below 0.8 times the second distance and counted distinct correct reference points within 4 px of the known projection. The test used one visible marker at a time. It omits autofocus, printer artifacts, hand movement and live pose estimation.

## Size, cut lines and contact

Two 4-inch columns on 8½-inch Letter leave ¼ inch at either side. Check that the printer can print that close to the edge at actual size. On pages 1 and 2, trim the outer paper, then split the 8-inch square at 4 inches in each direction. Each marker has a black frame about 1.4 mm thick. Aim down the center of the combined 2.8 mm seam. Cut the cards apart before starting the game.

A ⅛-inch white edge on a 4-inch card would reduce the tracked width to 3¾ inches. Using the full width gives about 6.7% more camera pixels across the marker at a fixed distance. The tradeoff is less cutting tolerance. The QR cover has its own [four-module white margin](https://www.qrcode.com/en/howto/code.html) inside its 4-inch image. Keep the full 5½-inch cover around it when cutting page 3.

Contact follows the visible models, flame and water. There is no fixed marker distance for activation or release. A held pair fires once. Separate the objects until the contact rings disappear to rearm the pair.

## Verify with the actual phone

1. Print page 1 at 100%. Measure a 4-inch black square and cut the cards using the [print instructions](README.md#prepare-the-hunt).
2. In the intended lighting, start with the chest alone, flat and still, filling at least a quarter of the camera frame. Bring the lighter into view. Keep fingers and glare off both images.
3. Repeat ten times from the same distance, then try a tilted view. Record time to first stable object, wrong identities, visible jitter, losses and recovery after a brief cover. Check that three brief flame contacts separated by a small visible gap produce exactly three burns.
4. Repeat with the box upright and the loose card in hand. Compare any alternative on the same phone, stock and lighting with its own matching reference images and physical width. Prefer the design that reliably acquires both cards and preserves deliberate contacts at the actual playing distance.
