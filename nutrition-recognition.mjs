import {env, pipeline, RawImage} from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/transformers.min.js';

env.allowLocalModels = false;
env.backends.onnx.wasm.numThreads = 1;

self.onmessage = async ({data}) => {
  try {
    const classify = await pipeline('image-classification','onnx-community/swin-finetuned-food101-ONNX',{
      device:'wasm', dtype:'q4', revision:'e5e50bfc6425aa546f3b4421ca8bd79d0dd610b8'
    });
    const results = await classify(await RawImage.fromBlob(data),{top_k:3});
    self.postMessage({results});
  } catch (error) {
    self.postMessage({error:String(error)});
  }
};
