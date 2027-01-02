/**
 * 期末复习页：点视频下面的分节跳到那一节；播到哪一节，那个分节按钮亮着；同一时间只放一个视频。
 * 标记在 pages/math/review.astro：每个 <video data-video=…> 对应一组 <button data-chapter=… data-t=秒>。
 */
const root = document.querySelector<HTMLElement>('[data-review]');
if (root) {
  const videos = [...root.querySelectorAll<HTMLVideoElement>('video[data-video]')];
  videos.forEach((video) => {
    const slug = video.dataset.video ?? '';
    const items = [...root.querySelectorAll<HTMLButtonElement>(`[data-chapter="${slug}"]`)];
    const starts = items.map((b) => Number(b.dataset.t));
    const lit = (k: number) => items.forEach((b, i) => b.classList.toggle('is-now', i === k));
    const mark = () => {
      let k = 0;
      starts.forEach((t, i) => {
        if (video.currentTime + 0.05 >= t) k = i;
      });
      lit(k);
    };
    video.addEventListener('timeupdate', mark);
    video.addEventListener('seeked', mark);
    mark();
    // 一个在放，别的暂停
    video.addEventListener('play', () => videos.forEach((v) => v !== video && v.pause()));
    items.forEach((b) =>
      b.addEventListener('click', () => {
        // 手机上分节按钮在视频下面，点的时候视频可能已经滚出视口：先把视频滚回来，再跳过去播
        const top = video.getBoundingClientRect().top;
        if (top < 72 || top > window.innerHeight - 120) video.scrollIntoView({ block: 'center', behavior: 'smooth' });
        video.currentTime = Number(b.dataset.t);
        void video.play().catch(() => {});
        lit(items.indexOf(b));
      }),
    );
  });
}
