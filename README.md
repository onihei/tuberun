# TUBE RUN

ネオンチューブの中を疾走するハイパーカジュアル3Dランナー。スマホWebがメインターゲット（PCのマウス/キーボードにも対応）。

## 遊び方

- チューブ内壁の8レーンを自機が自動で前進する
- **左右スワイプ**（PC: マウスドラッグ / ←→キー / A・Dキー）でチューブを回転して障害物を回避
- オーブを連続で取るとコンボでスコア倍増、障害物すれすれを抜けるとニアミスボーナス
- 400mごとにゾーンが変わり、色とBGMの熱量が上がっていく

## アーキテクチャ

nasbi / kaeru と同系統の pnpm + Turbo モノレポ。

```
packages/
  shared/  型・バリデーション・ハイスコアロジック（web/server共有）
  server/  Hono ハイスコアAPI + 静的配信（port 10160）
  web/     Vite + React + React Three Fiber + Zustand
```

- **3D**: Three.js + R3F。板ポリ（フラットシェーディング）+ Bloom/色収差/ビネットのネオン演出。障害物・オーブ・リング・スピードラインはすべてInstancedMesh
- **ゲームロジック**: `web/src/game/runtime.ts` は three 非依存の純粋TSで、vitest でテスト
- **オーディオ**: 音声ファイルなし。`web/src/audio/audio-engine.ts` がSE/BGMをWeb Audioでリアルタイム合成（BGMは先読みステップシーケンサー）。AudioContext はようこそ画面の「入室」ジェスチャーで unlock
- **ニックネーム**: `susipero:nickname` を localStorage で共有（nasbi/kaeru と同じ名前が使われる）

## 開発

```sh
pnpm install
pnpm dev        # web: http://localhost:5173 / server: http://localhost:10160
pnpm test
pnpm build
```

webのdevサーバは `/api` を localhost:10160 へプロキシする。serverを起動していなくてもランキング以外は動く。

## デプロイ

```sh
./deploy.sh   # VITE_BASE_PATH=/tuberun/ でbuild → susipero へ scp → pm2 restart（初回はstart）
```

公開URL: https://susipero.com/tuberun/

- nginx が `/tuberun/` を `~/workspace/tuberun/packages/web/dist/` から配信し、`/tuberun/api/*` を `127.0.0.1:10160` へ rewrite プロキシする（/etc/nginx/nginx.conf、kaeru等と同じ方式）
- サーバ側 `~/workspace/tuberun` は GitHub リポジトリの clone。`pnpm install` 済みであること（server の hono 等のランタイム依存に必要）
- ハイスコアは `packages/server/data/highscores.json` に保存される
