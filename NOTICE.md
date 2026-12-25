# 라이선스와 출처

이 앱 전체는 [GNU AGPL-3.0](LICENSE)으로 배포합니다. 어떤 보증도 없습니다.

## 자세 모델: YOLO11n-pose

- 파일: `pose/yolo11n_pose_512x384.bin` (내용은 ONNX)
- 만든 곳: Ultralytics, <https://github.com/ultralytics/ultralytics>
- 라이선스: AGPL-3.0
- 원본: <https://github.com/ultralytics/assets/releases/tag/v8.3.0>
- **바꾼 점:** 입력 크기를 640x640에서 세로 512, 가로 384로 바꾸고 확장자를 `.bin`으로 바꿨습니다. (2026년 12월)

## 실행 엔진: ONNX Runtime Web 1.31.1

- 파일: `pose/ort.wasm.min.mjs`, `pose/ort-wasm-simd-threaded.mjs`, `pose/ort-wasm-simd-threaded.wasm`
- Copyright (c) Microsoft Corporation, <https://github.com/microsoft/onnxruntime>
- 라이선스: [MIT](licenses/onnxruntime-LICENSE.txt)
