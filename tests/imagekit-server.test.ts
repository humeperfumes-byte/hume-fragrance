import assert from "node:assert/strict";
import test from "node:test";
import { imagekitConfig, uploadAuthentication, verifiedImagekitFile } from "../lib/imagekit-server";

test("ImageKit uploads work with two keys and no delivery endpoint", async () => {
  const saved = { publicKey: process.env.IMAGEKIT_PUBLIC_KEY, privateKey: process.env.IMAGEKIT_PRIVATE_KEY, endpoint: process.env.IMAGEKIT_URL_ENDPOINT };
  const originalFetch = globalThis.fetch;
  try {
    process.env.IMAGEKIT_PUBLIC_KEY = "public_test";
    process.env.IMAGEKIT_PRIVATE_KEY = "private_test";
    delete process.env.IMAGEKIT_URL_ENDPOINT;
    assert.equal(imagekitConfig().configured, true);
    assert.equal(uploadAuthentication().publicKey, "public_test");
    globalThis.fetch = async () => Response.json({ filePath: "/hume-motion/photo.jpg", url: "https://ik.imagekit.io/test/photo.jpg", fileType: "image" });
    assert.equal((await verifiedImagekitFile("file-test")).url, "https://ik.imagekit.io/test/photo.jpg");
    process.env.IMAGEKIT_URL_ENDPOINT = "https://ik.imagekit.io/old-endpoint";
    assert.equal((await verifiedImagekitFile("file-test")).url, "https://ik.imagekit.io/test/photo.jpg");
    globalThis.fetch = async () => Response.json({ filePath: "/other/photo.jpg", url: "https://ik.imagekit.io/test/photo.jpg", fileType: "image" });
    await assert.rejects(verifiedImagekitFile("file-test"), /Unexpected gallery file/);
    globalThis.fetch = async () => Response.json({ filePath: "/hume-motion/photo.jpg", url: "https://untrusted.example/photo.jpg", fileType: "image" });
    await assert.rejects(verifiedImagekitFile("file-test"), /Unexpected gallery file/);
    delete process.env.IMAGEKIT_PRIVATE_KEY;
    assert.equal(imagekitConfig().configured, false);
  } finally {
    globalThis.fetch = originalFetch;
    for (const [key, value] of Object.entries({ IMAGEKIT_PUBLIC_KEY: saved.publicKey, IMAGEKIT_PRIVATE_KEY: saved.privateKey, IMAGEKIT_URL_ENDPOINT: saved.endpoint })) {
      if (value === undefined) delete process.env[key]; else process.env[key] = value;
    }
  }
});
