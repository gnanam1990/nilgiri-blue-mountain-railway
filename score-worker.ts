// Use small transferable chunks so audio scheduling never monopolises a frame.
import { section } from "./score";
self.onmessage = ({ data: { at, len } }) => {
  const pair = section(at, len);
  (self as unknown as Worker).postMessage(
    { at, len, pair },
    pair.map((x) => x.buffer),
  );
};
