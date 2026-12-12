export const fxSinglePhoto = {
  code: 200,
  message: 'OK',
  tweet: {
    id: '1001',
    author: { screen_name: 'alice' },
    media: {
      all: [
        {
          type: 'photo',
          url: 'https://pbs.twimg.com/media/abc123.jpg',
          width: 1200,
          height: 900,
        },
      ],
    },
  },
};

export const fxMultiPhoto = {
  code: 200,
  message: 'OK',
  tweet: {
    id: '1002',
    author: { screen_name: 'bob' },
    media: {
      all: [
        { type: 'photo', url: 'https://pbs.twimg.com/media/one.jpg', width: 800, height: 800 },
        { type: 'photo', url: 'https://pbs.twimg.com/media/two.png', width: 640, height: 480 },
      ],
    },
  },
};

export const fxGifAndVideo = {
  code: 200,
  message: 'OK',
  tweet: {
    id: '1003',
    author: { screen_name: 'carol' },
    media: {
      all: [
        {
          type: 'gif',
          url: 'https://video.twimg.com/tweet_video/clip.mp4',
          thumbnail_url: 'https://pbs.twimg.com/tweet_video_thumb/clip.jpg',
          width: 480,
          height: 270,
          duration: 3.5,
        },
      ],
    },
  },
};

export const fxTextOnly = {
  code: 200,
  message: 'OK',
  tweet: {
    id: '20',
    author: { screen_name: 'jack' },
  },
};

export const fxNotFound = {
  code: 404,
  message: 'NOT_FOUND',
};

export const vxVideo = {
  tweetID: '1004',
  user_screen_name: 'dave',
  media_extended: [
    {
      type: 'video',
      url: 'https://video.twimg.com/ext_tw_video/1004/pu/vid/720x720/vid.mp4',
      thumbnail_url: 'https://pbs.twimg.com/ext_tw_video_thumb/1004/pu/img/thumb.jpg',
      size: { width: 720, height: 720 },
      duration_millis: 6200,
    },
  ],
};
