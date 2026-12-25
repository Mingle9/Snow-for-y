// ============================================================
// 🎄 专属蓝粉 3D 圣诞树配置中心
// ============================================================

export const GIFT_CONFIG = {
  pageTitle: 'Y Merry Christmas',

  // 背景音乐（已无损剪辑并嵌入 ./assets/bgm.mp3）
  bgm: {
    customAudioUrl: './assets/bgm.mp3',
    volume: 0.72,
  },

  // 环绕圣诞树周边的 7 张隐藏照片（未点开显示冰晶背面，点开翻看后直接显示缩略相框继续绕树旋转，支持再次点击重看）
  photos: [
    { id: 1, src: './assets/photos/photo_1.jpg', caption: '镜头里，刚好装下一整个好心情' },
    { id: 2, src: './assets/photos/photo_2.jpg', caption: '不经意的一眼，被悄悄留了下来' },
    { id: 3, src: './assets/photos/photo_3.jpg', caption: '一起走过的冬夜，都值得好好存档' },
    { id: 4, src: './assets/photos/photo_4.jpg', caption: '季节在变，你的笑一直很温柔' },
    { id: 5, src: './assets/photos/photo_5.jpg', caption: '捡起一颗松果，也收好那天的晴朗' },
    { id: 6, src: './assets/photos/photo_6.jpg', caption: '被定格的一瞬间，翻到还是会开心' },
    { id: 7, src: './assets/photos/photo_7.jpg', caption: '晚风很轻，那天的光也刚好' },
  ],

  // 树底 8 个 3D 礼盒各自对应的一句话（严格保留手动换行符 \n，避免生硬断词）
  giftMessages: [
    '冬天风很大，\n幸好你一直在旁边。',
    '愿这一年的细碎开心，\n都像今晚的雪，轻轻落满肩头。',
    '没什么宏大的心愿，\n只盼往后每个冷天，都能慢慢一起走。',
    '世界偶尔很吵，\n和你待在一起的时候，刚好很安静。',
    '平安顺遂，万事轻盈，\n剩下的小烦恼，可以分我一半。',
    '这一年最喜欢的瞬间，\n都藏在和你并肩的日常里。',
    '愿你一直自在明朗，\n永远有温柔的光落在你眼里。',
    '圣诞快乐，忆。\n往后的冬天，也想继续和你一起过\n想要了解你一遍又一遍',
  ],
};
