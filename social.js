/* ============================================================
   匿声 Social - social.js
   Pure frontend SPA. All data stored in localStorage.
   IIFE-wrapped to avoid polluting global scope.
   ============================================================ */

(function () {
  'use strict';

  /* ============================================================
     SECTION 1: CONSTANTS & CONFIG
     ============================================================ */

  const STORE = {
    USERS:        'sn_users',
    POSTS:        'sn_posts',
    CURRENT_USER: 'sn_currentUser',
    MESSAGES:     'sn_messages',
  };

  const TOPICS = ['日常吐槽', '情感倾诉', '趣事分享', '深夜电台', '秘密花园', '社会观察'];

  const TOPIC_COLORS = {
    '日常吐槽': '#f59e0b',
    '情感倾诉': '#ec4899',
    '趣事分享': '#10b981',
    '深夜电台': '#6366f1',
    '秘密花园': '#8b5cf6',
    '社会观察': '#0ea5e9',
  };

  const AVATAR_COLORS = [
    '#6366f1', '#8b5cf6', '#ec4899', '#f59e0b',
    '#10b981', '#0ea5e9', '#ef4444', '#f97316',
  ];

  /* ============================================================
     SECTION 2: ALIAS GENERATOR
     ============================================================ */

  const ALIAS_ADJ = [
    '神秘', '月光', '迷途', '孤独', '沉默', '自由', '深海', '星空',
    '午夜', '微风', '流浪', '清醒', '遗忘', '朦胧', '温柔', '无常',
  ];

  const ALIAS_ANIMAL = [
    '灰狐', '白鹿', '黑猫', '蓝鸟', '雪狼', '银鱼', '幽灵', '蝴蝶',
    '星猫', '夜枭', '月兔', '云豹', '海豚', '红狐', '雾鹤', '幻狼',
  ];

  function generateAlias() {
    const adj    = ALIAS_ADJ[Math.floor(Math.random() * ALIAS_ADJ.length)];
    const animal = ALIAS_ANIMAL[Math.floor(Math.random() * ALIAS_ANIMAL.length)];
    const num    = String(Math.floor(Math.random() * 900) + 100);
    return adj + animal + '#' + num;
  }

  function generateAvatarColor() {
    return AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
  }

  function getAvatarInitial(alias) {
    return alias ? alias.charAt(0) : '?';
  }

  // Deterministic color from alias string for seed/anonymous posts
  function getAvatarColorForAlias(alias) {
    var hash = 0;
    for (var i = 0; i < alias.length; i++) {
      hash = alias.charCodeAt(i) + ((hash << 5) - hash);
    }
    return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
  }

  /* ============================================================
     SECTION 3: STORAGE LAYER
     ============================================================ */

  var DB = {
    getUsers: function () {
      return JSON.parse(localStorage.getItem(STORE.USERS) || '[]');
    },
    saveUsers: function (u) {
      localStorage.setItem(STORE.USERS, JSON.stringify(u));
    },
    getPosts: function () {
      return JSON.parse(localStorage.getItem(STORE.POSTS) || '[]');
    },
    savePosts: function (p) {
      localStorage.setItem(STORE.POSTS, JSON.stringify(p));
    },
    getMessages: function () {
      return JSON.parse(localStorage.getItem(STORE.MESSAGES) || '[]');
    },
    saveMessages: function (m) {
      localStorage.setItem(STORE.MESSAGES, JSON.stringify(m));
    },
    getCurrentId: function () {
      return localStorage.getItem(STORE.CURRENT_USER);
    },
    setCurrentId: function (id) {
      localStorage.setItem(STORE.CURRENT_USER, id);
    },
    clearCurrentId: function () {
      localStorage.removeItem(STORE.CURRENT_USER);
    },
    getCurrentUser: function () {
      var id = this.getCurrentId();
      if (!id) return null;
      return this.getUsers().find(function (u) { return u.id === id; }) || null;
    },
    findUserByEmail: function (email) {
      return this.getUsers().find(function (u) { return u.email === email.toLowerCase(); }) || null;
    },
    addUser: function (user) {
      var users = this.getUsers();
      users.push(user);
      this.saveUsers(users);
    },
    addPost: function (post) {
      var posts = this.getPosts();
      posts.unshift(post);
      this.savePosts(posts);
    },
    updatePost: function (updatedPost) {
      var posts = this.getPosts();
      var idx = posts.findIndex(function (p) { return p.id === updatedPost.id; });
      if (idx !== -1) { posts[idx] = updatedPost; this.savePosts(posts); }
    },
    deletePost: function (postId, userId) {
      var posts = this.getPosts().filter(function (p) {
        return !(p.id === postId && p.userId === userId);
      });
      this.savePosts(posts);
    },
  };

  /* ============================================================
     SECTION 4: SEED DATA
     ============================================================ */

  function seedIfEmpty() {
    if (DB.getPosts().length > 0) return;
    var now = Date.now();
    var seeds = [
      {
        id: 'seed_6', userId: 'seed_u6', alias: '无常幻狼#615',
        topic: '社会观察',
        content: '地铁上看到一对老夫妻，老爷爷给老奶奶系鞋带，低着头很认真的样子。旁边一堆年轻人都在刷手机，只有我看见了这一幕。',
        likes: 38, likedBy: [], createdAt: now - 3600000 * 1,
        comments: [
          { id: 'sc6a', alias: '自由雪狼#290', content: '这才是爱情', createdAt: now - 3200000 },
        ],
      },
      {
        id: 'seed_1', userId: 'seed_u1', alias: '深海幽灵#001',
        topic: '深夜电台',
        content: '今天第一次来这里，感觉大家都很坦诚。这种不被认识的感觉，反而让我想说很多真话。你们也是这样吗？',
        likes: 12, likedBy: [], createdAt: now - 3600000 * 5,
        comments: [
          { id: 'sc1a', alias: '月光白鹿#392', content: '我也是，说不定我们在现实中见过呢', createdAt: now - 3200000 },
          { id: 'sc1b', alias: '微风蝴蝶#774', content: '匿名才能说真话，这里挺好的', createdAt: now - 2800000 },
        ],
      },
      {
        id: 'seed_2', userId: 'seed_u2', alias: '神秘灰狐#247',
        topic: '日常吐槽',
        content: '上班摸鱼的第三年，终于鱼到了自己都不好意思。今天老板表扬我"专注"，我差点没绷住。',
        likes: 31, likedBy: [], createdAt: now - 3600000 * 2,
        comments: [],
      },
      {
        id: 'seed_3', userId: 'seed_u3', alias: '午夜蝴蝶#558',
        topic: '情感倾诉',
        content: '暗恋了三年的人，今天终于表白了。被拒了，但是感觉反而轻松了很多。也许喜欢一个人不一定要在一起，就只是喜欢着也挺好的。',
        likes: 47, likedBy: [], createdAt: now - 7200000,
        comments: [
          { id: 'sc3a', alias: '流浪黑猫#174', content: '勇敢的人！你已经做到很多人做不到的事了', createdAt: now - 7000000 },
          { id: 'sc3b', alias: '孤独星猫#823', content: '三年了，真的不容易。好好的', createdAt: now - 6500000 },
        ],
      },
      {
        id: 'seed_4', userId: 'seed_u4', alias: '清醒月兔#339',
        topic: '趣事分享',
        content: '今天骑共享单车，前面一只猫坐在路中间不动，我们就这么对视了大概三十秒，最后还是我先走了。',
        likes: 63, likedBy: [], createdAt: now - 10800000,
        comments: [
          { id: 'sc4a', alias: '温柔夜枭#421', content: '哈哈哈猫赢了', createdAt: now - 10600000 },
        ],
      },
      {
        id: 'seed_5', userId: 'seed_u5', alias: '遗忘云豹#782',
        topic: '秘密花园',
        content: '有一件事一直没和人说过：我每次难过的时候都会去超市转一圈。不买东西，就是看看那些整齐摆放的商品，感觉好像世界还是有秩序的。',
        likes: 89, likedBy: [], createdAt: now - 86400000,
        comments: [
          { id: 'sc5a', alias: '沉默银鱼#156', content: '我也有类似的习惯，去便利店买一杯热饮，站在门口喝，感觉能平静一点', createdAt: now - 85000000 },
          { id: 'sc5b', alias: '深海幽灵#001', content: '这个习惯很治愈', createdAt: now - 84000000 },
        ],
      },
    ];
    // Add in reverse so newest ends up at top after unshift
    seeds.slice().reverse().forEach(function (p) { DB.addPost(p); });
  }

  /* ============================================================
     SECTION 5: PASSWORD HASH (simple, frontend-only)
     ============================================================ */

  function simpleHash(str) {
    var hash = 5381;
    for (var i = 0; i < str.length; i++) {
      hash = ((hash << 5) + hash) + str.charCodeAt(i);
      hash |= 0;
    }
    return String(hash >>> 0);
  }

  /* ============================================================
     SECTION 6: AUTH LOGIC
     ============================================================ */

  function register(email, password, password2) {
    if (!email || !password) return { ok: false, err: '请填写完整信息' };
    if (password !== password2)  return { ok: false, err: '两次密码不一致' };
    if (password.length < 6)     return { ok: false, err: '密码至少6位' };
    if (DB.findUserByEmail(email)) return { ok: false, err: '该邮箱已注册' };

    var user = {
      id:           'u_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8),
      email:        email.toLowerCase().trim(),
      passwordHash: simpleHash(password),
      alias:        pendingAlias || generateAlias(),
      avatarColor:  generateAvatarColor(),
      createdAt:    Date.now(),
    };
    DB.addUser(user);
    DB.setCurrentId(user.id);
    return { ok: true, user: user };
  }

  function login(email, password) {
    if (!email || !password) return { ok: false, err: '请填写完整信息' };
    var user = DB.findUserByEmail(email);
    if (!user)                                      return { ok: false, err: '邮箱未注册' };
    if (user.passwordHash !== simpleHash(password)) return { ok: false, err: '密码错误' };
    DB.setCurrentId(user.id);
    return { ok: true, user: user };
  }

  function logout() {
    DB.clearCurrentId();
    showAuth();
  }

  /* ============================================================
     SECTION 7: ROUTER
     ============================================================ */

  var currentView = null;

  var routes = {
    feed:    renderFeed,
    topics:  renderTopics,
    compose: renderCompose,
    chat:    renderChat,
    profile: renderProfile,
  };

  function navigate(view) {
    if (!routes[view]) view = 'feed';

    // Update nav active state
    document.querySelectorAll('.sn-nav-btn').forEach(function (btn) {
      btn.classList.toggle('active', btn.dataset.view === view);
    });

    currentView = view;

    var main = document.getElementById('sn-main');
    main.innerHTML = '';
    main.scrollTop = 0;
    routes[view](main);
  }

  /* ============================================================
     SECTION 8: UTILITIES
     ============================================================ */

  function cloneTemplate(id) {
    return document.getElementById(id).content.cloneNode(true);
  }

  function timeAgo(ts) {
    var diff = Date.now() - ts;
    var m    = Math.floor(diff / 60000);
    var h    = Math.floor(diff / 3600000);
    var d    = Math.floor(diff / 86400000);
    if (m < 1)   return '刚刚';
    if (m < 60)  return m + '分钟前';
    if (h < 24)  return h + '小时前';
    if (d < 30)  return d + '天前';
    return Math.floor(d / 30) + '个月前';
  }

  function formatTime(ts) {
    var d = new Date(ts);
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function showToast(msg) {
    var toast = document.querySelector('.sn-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.className = 'sn-toast';
      document.body.appendChild(toast);
    }
    toast.textContent = msg;
    toast.classList.add('sn-toast--show');
    setTimeout(function () { toast.classList.remove('sn-toast--show'); }, 2500);
  }

  function uid() {
    return '_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
  }

  /* ============================================================
     SECTION 9: POST CARD RENDERING
     ============================================================ */

  function renderPostCard(post) {
    var frag = cloneTemplate('tmpl-post-card');
    var card = frag.querySelector('.sn-post-card');
    var user = DB.getCurrentUser();

    card.dataset.postId = post.id;

    // Avatar
    var avatar = card.querySelector('.sn-post-avatar');
    avatar.style.background = getAvatarColorForAlias(post.alias);
    avatar.textContent = getAvatarInitial(post.alias);

    // Meta
    card.querySelector('.sn-post-alias').textContent = post.alias;
    card.querySelector('.sn-post-time').textContent  = timeAgo(post.createdAt);

    // Topic badge
    var badge = card.querySelector('.sn-topic-badge');
    badge.textContent       = post.topic;
    badge.style.color       = TOPIC_COLORS[post.topic] || '#6366f1';
    badge.style.background  = hexToRgba(TOPIC_COLORS[post.topic] || '#6366f1', 0.1);

    // Content
    card.querySelector('.sn-post-content').textContent = post.content;

    // Like state
    var likeBtn    = card.querySelector('.sn-like-btn');
    var likeCount  = card.querySelector('.sn-like-count');
    likeCount.textContent = post.likes;
    var isLiked = user && post.likedBy && post.likedBy.indexOf(user.id) !== -1;
    if (isLiked) likeBtn.classList.add('liked');

    likeBtn.addEventListener('click', function () {
      toggleLike(post.id, likeBtn);
    });

    // Comment toggle
    var commentBtn     = card.querySelector('.sn-comment-btn');
    var commentCount   = card.querySelector('.sn-comment-count');
    commentCount.textContent = (post.comments || []).length;

    commentBtn.addEventListener('click', function () {
      var section = card.querySelector('.sn-comments-section');
      var isOpen  = section.style.display !== 'none';
      section.style.display = isOpen ? 'none' : 'block';
      if (!isOpen) renderCommentSection(post.id, card);
    });

    // Delete button (own posts only)
    if (user && post.userId === user.id) {
      var deleteBtn    = document.createElement('button');
      deleteBtn.className   = 'sn-btn sn-btn--ghost sn-btn--sm sn-delete-btn';
      deleteBtn.textContent = '删除';
      deleteBtn.addEventListener('click', function () {
        DB.deletePost(post.id, user.id);
        card.remove();
        showToast('已删除');
      });
      card.querySelector('.sn-post-footer').appendChild(deleteBtn);
    }

    return card;
  }

  function hexToRgba(hex, alpha) {
    var r = parseInt(hex.slice(1, 3), 16);
    var g = parseInt(hex.slice(3, 5), 16);
    var b = parseInt(hex.slice(5, 7), 16);
    return 'rgba(' + r + ',' + g + ',' + b + ',' + alpha + ')';
  }

  /* ============================================================
     SECTION 10: COMMENTS
     ============================================================ */

  function renderCommentSection(postId, cardEl) {
    var posts   = DB.getPosts();
    var post    = posts.find(function (p) { return p.id === postId; });
    if (!post) return;

    var listEl = cardEl.querySelector('.sn-comment-list');
    listEl.innerHTML = '';

    (post.comments || []).forEach(function (c) {
      var entry = document.createElement('div');
      entry.className = 'sn-comment-entry';
      entry.innerHTML =
        '<span class="sn-comment-alias">' + escapeHtml(c.alias) + '</span>' +
        '<span class="sn-comment-text">' + escapeHtml(c.content) + '</span>' +
        '<span class="sn-comment-time sn-muted-text">' + timeAgo(c.createdAt) + '</span>';
      listEl.appendChild(entry);
    });

    // Comment submit (re-attach handler idempotently via replacing the button)
    var submitBtn  = cardEl.querySelector('.sn-comment-submit');
    var newBtn     = submitBtn.cloneNode(true);
    submitBtn.parentNode.replaceChild(newBtn, submitBtn);

    var input = cardEl.querySelector('.sn-comment-input');

    function doSubmit() {
      var text = input.value.trim();
      if (!text) return;
      var user = DB.getCurrentUser();
      if (!user) return;
      var allPosts = DB.getPosts();
      var idx = allPosts.findIndex(function (p) { return p.id === postId; });
      if (idx === -1) return;
      var comment = {
        id:        'c' + uid(),
        alias:     user.alias,
        content:   text,
        createdAt: Date.now(),
      };
      allPosts[idx].comments.push(comment);
      DB.savePosts(allPosts);
      input.value = '';
      cardEl.querySelector('.sn-comment-count').textContent = allPosts[idx].comments.length;
      renderCommentSection(postId, cardEl);
    }

    newBtn.addEventListener('click', doSubmit);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); doSubmit(); }
    });
  }

  /* ============================================================
     SECTION 11: LIKE SYSTEM
     ============================================================ */

  function toggleLike(postId, likeBtn) {
    var user  = DB.getCurrentUser();
    if (!user) return;
    var posts = DB.getPosts();
    var idx   = posts.findIndex(function (p) { return p.id === postId; });
    if (idx === -1) return;
    var post = posts[idx];
    post.likedBy = post.likedBy || [];
    var alreadyLiked = post.likedBy.indexOf(user.id) !== -1;
    if (alreadyLiked) {
      post.likes  = Math.max(0, post.likes - 1);
      post.likedBy = post.likedBy.filter(function (id) { return id !== user.id; });
      likeBtn.classList.remove('liked');
    } else {
      post.likes += 1;
      post.likedBy.push(user.id);
      likeBtn.classList.add('liked');
    }
    likeBtn.querySelector('.sn-like-count').textContent = post.likes;
    DB.savePosts(posts);
  }

  /* ============================================================
     SECTION 12: VIEW - FEED
     ============================================================ */

  function renderFeed(container) {
    var frag = cloneTemplate('tmpl-feed');
    container.appendChild(frag);

    var pillContainer = container.querySelector('#feed-topic-filter');

    TOPICS.forEach(function (topic) {
      var pill = document.createElement('button');
      pill.className      = 'sn-pill';
      pill.dataset.topic  = topic;
      pill.textContent    = topic;
      pill.addEventListener('click', function () {
        pillContainer.querySelectorAll('.sn-pill').forEach(function (p) { p.classList.remove('active'); });
        pill.classList.add('active');
        renderPostList(container.querySelector('#feed-post-list'), topic);
      });
      pillContainer.appendChild(pill);
    });

    renderPostList(container.querySelector('#feed-post-list'), '');
  }

  function renderPostList(listEl, topicFilter) {
    listEl.innerHTML = '';
    var posts = DB.getPosts();
    if (topicFilter) {
      posts = posts.filter(function (p) { return p.topic === topicFilter; });
    }
    if (posts.length === 0) {
      listEl.innerHTML = '<div class="sn-empty-state">暂时没有帖子<br>来第一个发言吧 ✍️</div>';
      return;
    }
    posts.forEach(function (post) {
      listEl.appendChild(renderPostCard(post));
    });
  }

  /* ============================================================
     SECTION 13: VIEW - TOPICS
     ============================================================ */

  function renderTopics(container) {
    var frag = cloneTemplate('tmpl-topics');
    container.appendChild(frag);
    var grid  = container.querySelector('#topics-grid');
    var posts = DB.getPosts();

    TOPICS.forEach(function (topic) {
      var count = posts.filter(function (p) { return p.topic === topic; }).length;
      var card  = document.createElement('div');
      card.className = 'sn-topic-card';
      card.innerHTML =
        '<span class="sn-topic-card-dot" style="background:' + TOPIC_COLORS[topic] + '"></span>' +
        '<span class="sn-topic-card-name">' + escapeHtml(topic) + '</span>' +
        '<span class="sn-topic-card-count">' + count + ' 帖</span>';
      card.addEventListener('click', function () {
        navigate('feed');
        setTimeout(function () {
          var btn = document.querySelector('[data-topic="' + topic + '"]');
          if (btn) btn.click();
        }, 30);
      });
      grid.appendChild(card);
    });
  }

  /* ============================================================
     SECTION 14: VIEW - COMPOSE
     ============================================================ */

  function renderCompose(container) {
    var frag = cloneTemplate('tmpl-compose');
    container.appendChild(frag);
    var user = DB.getCurrentUser();
    if (!user) return;

    container.querySelector('#compose-alias').textContent = user.alias;

    // Topic selector
    var pillRow      = container.querySelector('#compose-topic-select');
    var selectedTopic = TOPICS[0];

    TOPICS.forEach(function (topic, i) {
      var pill = document.createElement('button');
      pill.type      = 'button';
      pill.className = 'sn-pill' + (i === 0 ? ' active' : '');
      pill.textContent = topic;
      pill.addEventListener('click', function () {
        pillRow.querySelectorAll('.sn-pill').forEach(function (p) { p.classList.remove('active'); });
        pill.classList.add('active');
        selectedTopic = topic;
      });
      pillRow.appendChild(pill);
    });

    // Character counter
    var textarea = container.querySelector('#compose-content');
    var counter  = container.querySelector('#compose-count');
    textarea.addEventListener('input', function () {
      counter.textContent = textarea.value.length;
    });

    // Submit
    container.querySelector('#compose-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var content = textarea.value.trim();
      if (!content) {
        showToast('请写点内容');
        return;
      }
      var post = {
        id:        'p' + uid(),
        userId:    user.id,
        alias:     user.alias,
        topic:     selectedTopic,
        content:   content,
        likes:     0,
        likedBy:   [],
        createdAt: Date.now(),
        comments:  [],
      };
      DB.addPost(post);
      showToast('发布成功！');
      navigate('feed');
    });
  }

  /* ============================================================
     SECTION 15: VIEW - PROFILE
     ============================================================ */

  function renderProfile(container) {
    var frag = cloneTemplate('tmpl-profile');
    container.appendChild(frag);
    var user  = DB.getCurrentUser();
    if (!user) return;

    var posts = DB.getPosts().filter(function (p) { return p.userId === user.id; });
    var likes = posts.reduce(function (sum, p) { return sum + (p.likes || 0); }, 0);

    var avatar = container.querySelector('#profile-avatar');
    avatar.style.background = user.avatarColor;
    avatar.textContent      = getAvatarInitial(user.alias);

    container.querySelector('#profile-alias').textContent      = user.alias;
    container.querySelector('#profile-post-count').textContent = posts.length;
    container.querySelector('#profile-like-count').textContent = likes;

    var listEl = container.querySelector('#profile-post-list');
    if (posts.length === 0) {
      listEl.innerHTML = '<div class="sn-empty-state">还没有发过帖子<br>去广场说点什么吧</div>';
    } else {
      posts.forEach(function (p) { listEl.appendChild(renderPostCard(p)); });
    }

    container.querySelector('#profile-logout-btn').addEventListener('click', logout);
  }

  /* ============================================================
     SECTION 16: VIEW - CHAT (Random Match Simulation)
     ============================================================ */

  var CHAT_STRANGERS = [
    { alias: '流浪黑猫#174', color: '#8b5cf6' },
    { alias: '星空幽灵#663', color: '#0ea5e9' },
    { alias: '温柔夜枭#421', color: '#ec4899' },
    { alias: '自由云豹#839', color: '#10b981' },
    { alias: '沉默银鱼#156', color: '#f59e0b' },
  ];

  var ICEBREAKERS = [
    '嗨，你好 :)',
    '第一次用这个功能，有点紧张哈',
    '今天怎么了，有什么想聊的吗？',
  ];

  var SCRIPTED_RESPONSES = [
    '哈哈，是这样呀',
    '你说得有道理',
    '我懂你那种感觉',
    '真的吗，说来听听',
    '这很有意思，继续说',
    '你是怎么看这件事的？',
    '我最近也有类似的经历',
    '有时候就是这样，没办法',
    '嗯嗯，我在听',
    '听起来你需要说说话，我在',
    '哦？然后呢',
    '这也太有趣了',
    '说得对，完全理解',
    '啊，我也经历过类似的',
    '你觉得怎么样比较好呢？',
  ];

  var chatSession = null; // { stranger, icebreakIdx, ended }
  var chatContainer = null; // reference to the current chat view container

  function renderChat(container) {
    chatContainer = container;
    var frag = cloneTemplate('tmpl-chat');
    container.appendChild(frag);

    var startBtn  = container.querySelector('#chat-start-btn');
    var cancelBtn = container.querySelector('#chat-cancel-btn');
    var endBtn    = container.querySelector('#chat-end-btn');
    var sendBtn   = container.querySelector('#chat-send-btn');
    var chatInput = container.querySelector('#chat-input');

    startBtn.addEventListener('click', function () { startMatching(container); });
    cancelBtn.addEventListener('click', function () { cancelMatching(container); });
    endBtn.addEventListener('click', function () { endChat(container); });
    sendBtn.addEventListener('click', function () { sendUserMessage(container); });
    chatInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendUserMessage(container);
      }
    });
  }

  function startMatching(container) {
    if (chatSession && !chatSession.ended) {
      chatSession.ended = true;
    }
    chatSession = null;
    showChatState(container, 'matching');

    // Animate dots in matching text
    var matchingText = container.querySelector('#chat-matching-text');
    var dotCount = 0;
    var dotTimer = setInterval(function () {
      if (!matchingText || !document.contains(matchingText)) {
        clearInterval(dotTimer);
        return;
      }
      dotCount = (dotCount + 1) % 4;
      matchingText.textContent = '正在寻找陌生人' + '.'.repeat(dotCount);
    }, 500);

    setTimeout(function () {
      clearInterval(dotTimer);
      // Check if still on matching state
      var matching = container.querySelector('#chat-matching');
      if (!matching || matching.style.display === 'none') return;

      var stranger = CHAT_STRANGERS[Math.floor(Math.random() * CHAT_STRANGERS.length)];
      chatSession = { stranger: stranger, icebreakIdx: 0, ended: false };

      var peerAvatar = container.querySelector('#chat-peer-avatar');
      peerAvatar.style.background = stranger.color;
      peerAvatar.textContent      = getAvatarInitial(stranger.alias);
      container.querySelector('#chat-peer-alias').textContent = stranger.alias;

      showChatState(container, 'active');
      clearMessages(container);
      appendSystemMsg(container, '已与 ' + stranger.alias + ' 连接');

      sendNextIcebreaker(container);
    }, 3000);
  }

  function sendNextIcebreaker(container) {
    if (!chatSession || chatSession.ended) return;
    var idx = chatSession.icebreakIdx;
    if (idx >= ICEBREAKERS.length) return;

    var delay = 900 + Math.random() * 600;
    setTimeout(function () {
      if (!chatSession || chatSession.ended) return;
      appendPeerMsg(container, ICEBREAKERS[idx]);
      chatSession.icebreakIdx++;
      if (chatSession.icebreakIdx < ICEBREAKERS.length) {
        setTimeout(function () { sendNextIcebreaker(container); }, 1400 + Math.random() * 800);
      }
    }, delay);
  }

  function sendUserMessage(container) {
    if (!chatSession || chatSession.ended) {
      showToast('请先开始匹配');
      return;
    }
    var input = container.querySelector('#chat-input');
    var text  = input.value.trim();
    if (!text) return;

    appendSelfMsg(container, text);
    input.value = '';
    input.focus();

    var replyDelay = 1200 + Math.random() * 1800;
    setTimeout(function () {
      if (!chatSession || chatSession.ended) return;
      var reply = SCRIPTED_RESPONSES[Math.floor(Math.random() * SCRIPTED_RESPONSES.length)];
      appendPeerMsg(container, reply);
    }, replyDelay);
  }

  function cancelMatching(container) {
    if (chatSession) chatSession.ended = true;
    chatSession = null;
    showChatState(container, 'idle');
  }

  function endChat(container) {
    if (chatSession) chatSession.ended = true;
    chatSession = null;
    appendSystemMsg(container, '对话已结束');
    setTimeout(function () { showChatState(container, 'idle'); }, 1500);
  }

  function showChatState(container, state) {
    var idle     = container.querySelector('#chat-idle');
    var matching = container.querySelector('#chat-matching');
    var active   = container.querySelector('#chat-active');
    if (!idle || !matching || !active) return;
    idle.style.display     = state === 'idle'     ? 'flex' : 'none';
    matching.style.display = state === 'matching' ? 'flex' : 'none';
    active.style.display   = state === 'active'   ? 'flex' : 'none';
  }

  function clearMessages(container) {
    var el = container.querySelector('#chat-messages');
    if (el) el.innerHTML = '';
  }

  function appendSelfMsg(container, text) { appendMsg(container, text, 'self'); }
  function appendPeerMsg(container, text) { appendMsg(container, text, 'peer'); }

  function appendSystemMsg(container, text) {
    var el = document.createElement('div');
    el.className = 'sn-message sn-message--system';
    el.innerHTML = '<span class="sn-message-text">' + escapeHtml(text) + '</span>';
    appendToMessages(container, el);
  }

  function appendMsg(container, text, side) {
    var el = document.createElement('div');
    el.className = 'sn-message sn-message--' + side;
    el.innerHTML =
      '<span class="sn-message-text">' + escapeHtml(text) + '</span>' +
      '<span class="sn-message-time">' + formatTime(Date.now()) + '</span>';
    appendToMessages(container, el);
  }

  function appendToMessages(container, el) {
    var messagesEl = container.querySelector('#chat-messages');
    if (!messagesEl) return;
    messagesEl.appendChild(el);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  /* ============================================================
     SECTION 17: AUTH UI WIRING
     ============================================================ */

  var pendingAlias = ''; // holds alias generated in register form

  function showAuth() {
    document.getElementById('sn-view-auth').style.display = 'flex';
    document.getElementById('sn-shell').style.display     = 'none';
    chatSession = null;
  }

  function showApp() {
    document.getElementById('sn-view-auth').style.display = 'none';
    document.getElementById('sn-shell').style.display     = 'flex';
    updateHeaderUser();
    navigate('feed');
  }

  function updateHeaderUser() {
    var user   = DB.getCurrentUser();
    var userEl = document.getElementById('sn-header-user');
    if (!user || !userEl) return;
    userEl.innerHTML =
      '<div class="sn-avatar sn-avatar--sm" style="background:' + user.avatarColor + '">' +
      escapeHtml(getAvatarInitial(user.alias)) + '</div>' +
      '<span class="sn-header-alias">' + escapeHtml(user.alias) + '</span>';
  }

  function refreshAliasPreview() {
    pendingAlias = generateAlias();
    var el = document.getElementById('sn-alias-text');
    if (el) el.textContent = pendingAlias;
  }

  function wireAuth() {
    // Tab switching
    document.getElementById('sn-auth-tabs').addEventListener('click', function (e) {
      var tab = e.target.closest('[data-tab]');
      if (!tab) return;
      document.querySelectorAll('#sn-auth-tabs .sn-tab').forEach(function (t) {
        t.classList.toggle('active', t === tab);
      });
      var isLogin = tab.dataset.tab === 'login';
      document.getElementById('sn-login-form').style.display    = isLogin ? 'flex' : 'none';
      document.getElementById('sn-register-form').style.display = isLogin ? 'none' : 'flex';
      if (!isLogin) refreshAliasPreview();
    });

    // Alias refresh button
    document.getElementById('sn-refresh-alias').addEventListener('click', function () {
      refreshAliasPreview();
    });

    // Login
    document.getElementById('sn-login-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var email = document.getElementById('sn-login-email').value;
      var pass  = document.getElementById('sn-login-pass').value;
      var res   = login(email, pass);
      var errEl = document.getElementById('sn-login-error');
      if (res.ok) {
        errEl.textContent = '';
        showApp();
      } else {
        errEl.textContent = res.err;
      }
    });

    // Register
    document.getElementById('sn-register-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var email  = document.getElementById('sn-reg-email').value;
      var pass   = document.getElementById('sn-reg-pass').value;
      var pass2  = document.getElementById('sn-reg-pass2').value;
      var res    = register(email, pass, pass2);
      var errEl  = document.getElementById('sn-reg-error');
      if (res.ok) {
        errEl.textContent = '';
        showApp();
      } else {
        errEl.textContent = res.err;
      }
    });

    // Generate initial alias preview
    refreshAliasPreview();
  }

  /* ============================================================
     SECTION 18: NAV WIRING
     ============================================================ */

  function wireNav() {
    document.getElementById('sn-nav').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-view]');
      if (!btn) return;
      navigate(btn.dataset.view);
    });
  }

  /* ============================================================
     SECTION 19: BOOTSTRAP
     ============================================================ */

  function init() {
    seedIfEmpty();
    wireAuth();
    wireNav();

    if (DB.getCurrentUser()) {
      showApp();
    } else {
      showAuth();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
