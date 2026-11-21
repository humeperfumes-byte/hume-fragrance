import assert from "node:assert/strict";
import test from "node:test";
import { motionImage, motionVideo } from "../lib/motion-media";

test("ImageKit image sizing replaces transforms without duplicating query parameters", () => {
  const url = motionImage("https://ik.imagekit.io/hume/moment.jpg?tr=w-10&v=2", 640);
  assert.equal(new URL(url).searchParams.get("tr"), "w-640,q-75,f-auto");
  assert.equal(new URL(url).searchParams.get("v"), "2");
  assert.equal(motionImage(url, 640), url);
});
test("gallery transformations leave existing Cloudinary and local assets untouched", () => {
  for (const url of ["https://res.cloudinary.com/hume/image/upload/moment.jpg", "/videos/packing.mp4", "/images/ritual/packing-poster.png"]) {
    assert.equal(motionImage(url), url);
    assert.equal(motionVideo(url), url);
  }
});
test("video delivery uses a bounded resolution and compressed MP4", () => {
  const url = new URL(motionVideo("https://ik.imagekit.io/hume/film.mp4"));
  assert.equal(url.searchParams.get("tr"), "w-640,q-50,f-mp4");
  assert.equal(url.pathname, "/hume/film.mp4");
  assert.equal(new URL(motionVideo("https://ik.imagekit.io/hume/film.webm")).pathname, "/hume/film.webm/ik-video.mp4");
});
