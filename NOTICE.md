# 라이선스와 출처

스쿼트 코치. Copyright (C) 2026 t5nbws9cmz-stack

이 프로그램은 자유 소프트웨어입니다. [GNU Affero General Public License 버전 3](LICENSE)에 따라 다시 배포하거나 고칠 수 있습니다. 쓸모가 있기를 바라며 배포하지만 **어떤 보증도 없습니다.** 자세한 내용은 라이선스 원문을 보세요.

소스: <https://github.com/t5nbws9cmz-stack/squat-coach>

## 자세 모델: YOLO11n-pose

- 파일: `pose/yolo11n_pose_512x384.bin` (내용은 ONNX)
- 만든 곳: Ultralytics, <https://github.com/ultralytics/ultralytics>
- 라이선스: AGPL-3.0
- 원본: [v8.3.0 배포 파일](https://github.com/ultralytics/assets/releases/tag/v8.3.0) 가운데 [`yolo11n-pose.onnx`](https://github.com/ultralytics/assets/releases/download/v8.3.0/yolo11n-pose.onnx) (SHA-256 `93e2866b0ce678f99b4dd88af0c12e9ea2edf079a361dc2ecbc6226b77ff6408`)
- **바꾼 점(2026년 12월):** 입력 크기를 640x640에서 세로 512, 가로 384로 바꾸고 확장자를 `.bin`으로 바꿨습니다. 학습된 값은 그대로입니다.
- 바꾸는 방법: 저장소의 [`tools/convert-model.mjs`](https://github.com/t5nbws9cmz-stack/squat-coach/blob/main/tools/convert-model.mjs). 원본에서 똑같은 파일을 다시 만들 수 있습니다.

## 실행 엔진: ONNX Runtime Web 1.31.1

- 파일: `pose/ort.wasm.min.mjs`, `pose/ort-wasm-simd-threaded.mjs`, `pose/ort-wasm-simd-threaded.wasm`
- Copyright (c) Microsoft Corporation
- 소스: <https://github.com/microsoft/onnxruntime/tree/v1.31.1>
- 라이선스: [MIT](licenses/onnxruntime-LICENSE.txt). 엔진에 들어 있는 다른 프로그램의 안내는 [onnxruntime-ThirdPartyNotices.txt](licenses/onnxruntime-ThirdPartyNotices.txt)에 있습니다.
- 바꾼 점: `ort.wasm.min.mjs` 끝의 소스맵 주소 한 줄을 지웠습니다. 나머지는 npm 배포 파일과 같습니다.
