腹筋アプリの顔検出と、ストレッチアプリの姿勢検出に使う部品。Google の MediaPipe（Apache License 2.0、LICENSE 参照）。

- `vision_bundle.mjs` / `vision_wasm_internal.*` / `vision_wasm_nosimd_internal.*`: npm の `@mediapipe/tasks-vision` 0.10.21（nosimd は iOS 16.4 より前など、SIMD が使えない端末用）
- `blaze_face_short_range.tflite`: https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/
- `pose_landmarker_full.task`（ストレッチだけが使う）: https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/latest/

新しい版（1.5.0 で確認）は利用状況を Google に送るコードを含む。「映像も情報も送らない」と書いているので、上げる前に確認すること。
