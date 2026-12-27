let allPosts = [];

const searchInput = document.getElementById('searchInput');
const authorSelect = document.getElementById('authorSelect');
const sectionSelect = document.getElementById('sectionSelect');
const tagSelect = document.getElementById('tagSelect');
const postsContainer = document.getElementById('postsContainer');
const filtersBlock = document.getElementById('filters');

// 1. Загрузка JSON-файла и проверка URL
async function init() {
  try {
    const response = await fetch('./data.json');
    if (!response.ok) throw new Error(`Ошибка HTTP: ${response.status}`);
    
    allPosts = await response.json();
    populateFilters(allPosts);
    handleRouting(); // Проверяем, открыт ли конкретный пост или общий список
  } catch (error) {
    postsContainer.innerHTML = `<p>Не удалось загрузить базу постов: ${error.message}</p>`;
  }
}

// Проверка URL-параметра ?post=... (работает и при загрузке, и при нажатии кнопки «Назад» в браузере)
function handleRouting() {
  const urlParams = new URLSearchParams(window.location.search);
  const sharedPostId = urlParams.get('post');

  if (sharedPostId) {
    const targetPost = allPosts.find(p => p.post_id === sharedPostId);
    if (targetPost) {
      renderPosts([targetPost], true); // Режим полного поста
    } else {
      postsContainer.innerHTML = '<p><strong>Пост не найден или был удалён</strong></p>';
    }
  } else {
    applyFilters(); // Режим списка кратких карточек
  }
}

// 2. Заполнение фильтров с сортировкой по алфавиту
function populateFilters(posts) {
  const sortRu = (a, b) => a.localeCompare(b, 'ru');

  const authors = [...new Set(posts.map(p => p['author']).filter(Boolean))].sort(sortRu);
  const sections = [...new Set(posts.map(p => p['section']).filter(Boolean))].sort(sortRu);
  const tags = [...new Set(posts.flatMap(p => p['tags'] || []))].sort(sortRu);

  authors.forEach(author => {
    authorSelect.insertAdjacentHTML('beforeend', `<option value="${author}">${author}</option>`);
  });

  sections.forEach(section => {
    sectionSelect.insertAdjacentHTML('beforeend', `<option value="${section}">${section}</option>`);
  });

  tags.forEach(tag => {
    tagSelect.insertAdjacentHTML('beforeend', `<option value="${tag}">${tag}</option>`);
  });
}

// 3. Фильтрация (всегда показывает краткие карточки подходящих постов)
function applyFilters() {
  clearPostUrlParam();

  const query = searchInput.value.trim().toLowerCase();
  const selectedAuthor = authorSelect.value;
  const selectedSection = sectionSelect.value;
  const selectedTag = tagSelect.value;

  const filtered = allPosts.filter(post => {
    const matchText = !query || post.text?.toLowerCase().includes(query) || post.title?.toLowerCase().includes(query);
    const matchAuthor = !selectedAuthor || post['author'] === selectedAuthor;
    const matchSection = !selectedSection || post['section'] === selectedSection;
    const matchTag = !selectedTag || post['tags']?.includes(selectedTag);

    return matchText && matchAuthor && matchSection && matchTag;
  });

  renderPosts(filtered, false);
}

// Вспомогательная функция для получения заголовка (из поля title или первых 60 символов text)
function getPostTitle(post) {
  if (post.title) return post.title;
  return post.text.length > 60 ? post.text.slice(0, 60).trim() + '...' : post.text;
}

// 4. Отрисовка: либо КРАТКАЯ карточка (isSinglePost = false), либо ПОЛНЫЙ пост (isSinglePost = true)
function renderPosts(posts, isSinglePost = false) {
  if (posts.length === 0) {
    postsContainer.innerHTML = '<p><strong>Результат не найден</strong></p>';
    return;
  }

  // РЕЖИМ 1: ПОЛНОФОРМАТНЫЙ ПОСТ
  if (isSinglePost) {
    const post = posts[0];
    const tagsHtml = (post['tags'] || [])
      .map(tag => `<button type="button" class="post-tag" data-tag="${tag}">${tag}</button>`)
      .join('');

    postsContainer.innerHTML = `
      <div style="margin-bottom: 15px;">
        <button type="button" id="showAllBtn" style="cursor: pointer;">← Назад к списку постов</button>
      </div>
      <article style="padding: 15px 0;">
        <h2>${getPostTitle(post)}</h2>
        <div style="color: #666; margin-bottom: 12px;">
          <strong>Автор:</strong> ${post['author']} • <strong>Раздел:</strong> ${post['section']} • <strong>Дата:</strong> ${post['date']}
        </div>
        ${post.image ? `<img src="${post.image}" alt="" style="max-width: 100%; margin-bottom: 15px;">` : ''}
        ${post.image_2 ? `<img src="${post.image_2}" alt="" style="max-width: 100%; margin-bottom: 15px;">` : ''}
        ${post.image_3 ? `<img src="${post.image_3}" alt="" style="max-width: 100%; margin-bottom: 15px;">` : ''}
        ${post.image_4 ? `<img src="${post.image_4}" alt="" style="max-width: 100%; margin-bottom: 15px;">` : ''}
        ${post.image_5 ? `<img src="${post.image_5}" alt="" style="max-width: 100%; margin-bottom: 15px;">` : ''}
        <p style="line-height: 1.6; white-space: pre-line;">${post.text.join("")}</p>
        <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 20px; border-top: 1px solid #eee; padding-top: 12px;">
          <div>${tagsHtml}</div>
          <button type="button" class="share-btn" data-id="${post.post_id}" style="cursor: pointer;">
            🔗 Поделиться
          </button>
        </div>
      </article>
    `;
    return;
  }

  // РЕЖИМ 2: СПИСОК КРАТКИХ КАРТОЧЕК (Заголовок + маленькая картинка-ссылка)
  postsContainer.innerHTML = posts.map(post => {
    const postUrl = `?post=${post.post_id}`;
    const title = getPostTitle(post);

    return `
      <article class="article-small">
        <a href="${postUrl}" class="post-link" data-id="${post.post_id}">
          ${post.image 
            ? `<img src="${post.image}" alt="" >` 
            : `<div class="article-small_no_image">no image</div>`
          }
          <div>
            <h3 style="margin: 0 0 6px 0; color: #0066cc;">${title}</h3>
            <small style="color: #666;">${post['section']} • ${post['author']} • ${post['date']}</small>            
          </div>
        </a>
      </article>
    `;
  }).join('');
}

// Очистка ?post=... из URL
function clearPostUrlParam() {
  const url = new URL(window.location);
  if (url.searchParams.has('post')) {
    url.searchParams.delete('post');
    window.history.pushState({}, '', url);
  }
}

// 5. Обработка всех кликов внутри postsContainer
postsContainer.addEventListener('click', async (event) => {
  // Клик по краткой карточке (открываем полный пост без перезагрузки страницы)
  const postLink = event.target.closest('.post-link');
  if (postLink) {
    event.preventDefault(); // Отменяем стандартный переход с перезагрузкой
    const postId = postLink.dataset.id;
    const targetPost = allPosts.find(p => p.post_id === postId);
    
    if (targetPost) {
      const url = new URL(window.location);
      url.searchParams.set('post', postId);
      window.history.pushState({}, '', url); // Меняем адрес в браузере
      
      renderPosts([targetPost], true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    return;
  }

  // Клик по кнопке «← Назад к списку постов»
  if (event.target.id === 'showAllBtn') {
    applyFilters(); // Вернет отфильтрованный список кратких карточек
    return;
  }

  // Клик по тегу внутри полного поста
  const tagBtn = event.target.closest('.post-tag');
  if (tagBtn) {
    tagSelect.value = tagBtn.dataset.tag;
    applyFilters();
    filtersBlock.scrollIntoView({ behavior: 'smooth' });
    return;
  }

  // Клик по кнопке «Поделиться»
  const shareBtn = event.target.closest('.share-btn');
  if (shareBtn) {
    const shareUrl = new URL(window.location.href);
    shareUrl.searchParams.set('post', shareBtn.dataset.id);

    try {
      await navigator.clipboard.writeText(shareUrl.toString());
      const originalText = shareBtn.textContent;
      shareBtn.textContent = '✅ Ссылка скопирована!';
      setTimeout(() => shareBtn.textContent = originalText, 2000);
    } catch {
      prompt('Скопируйте ссылку на пост:', shareUrl.toString());
    }
  }
});

// Поддержка системной кнопки «Назад» / «Вперёд» в браузере
window.addEventListener('popstate', handleRouting);

// Фильтры и сброс
filtersBlock.addEventListener('change', applyFilters);
searchInput.addEventListener('input', applyFilters);

document.getElementById('resetBtn').addEventListener('click', () => {
  searchInput.value = '';
  authorSelect.value = '';
  sectionSelect.value = '';
  tagSelect.value = '';
  applyFilters();
});

init();
