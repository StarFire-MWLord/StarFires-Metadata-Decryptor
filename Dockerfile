FROM rust:latest AS wasm
RUN rustup target add wasm32-unknown-unknown
RUN cargo install wasm-bindgen-cli --version 0.2.100 --locked
WORKDIR /build
COPY . .
RUN cd web && cargo build --release --lib --target wasm32-unknown-unknown
RUN wasm-bindgen --target no-modules --out-dir /build/pkg web/target/wasm32-unknown-unknown/release/metadata_decryptor_web.wasm

FROM node:20-alpine
WORKDIR /app
COPY site/ site/
COPY --from=wasm /build/pkg/ site/pkg/
COPY server.js package.json ./
RUN sed -i "s/__BUILD__/$(date +%s)/g" site/index.html
EXPOSE 3000
CMD ["node", "server.js"]
