// 휴대폰에 저장할 파일 목록. 화면(sw.js로 등록된 서비스 워커)과 페이지가 함께 쓴다.
// 파일을 더하거나 바꾸면 tests/offline.test.mjs가 목록이 맞는지 알려준다.
self.APP={
  // 화면 파일: 배포할 때마다 새로 받는다
  SHELL:['index.html','app.css','files.js','manifest.webmanifest','icons/apple-touch-icon.png','icons/icon-192.png','icons/icon-512.png','icons/maskable-512.png',
    ...['advice','barbell','cache','coach','coach-prompt','compare','dialog','draw','export','log','main','measure','offline','person','pose','records','settings','squat','store','text','track','video'].map(n=>`js/${n}.js`)],
  // 모델과 실행 엔진: [경로, 크기, SHA-256]. 지문이 바뀐 파일만 다시 받는다
  POSE:[
    ['pose/ort.wasm.min.mjs',53683,'d2660d8fa03cc5e17dc9f77a27e622c109d46716305f3885ab3491d1d7358120'],
    ['pose/ort-wasm-simd-threaded.mjs',24738,'30ed0b5cd1182ede931fea448afb567d4dc705ec957af09f108a2be5f770dac3'],
    ['pose/ort-wasm-simd-threaded.wasm',14848852,'4b884c203b0fa48d057be3332c65513ff85aa3c5bddd6946acc0fab7ecda001d'],
    ['pose/yolo11n_pose_512x384.bin',11667349,'2af81da5a977a0e4ca148a3a933621b51eee90c54e36fd891586bfaaceffb378'],
  ],
};
