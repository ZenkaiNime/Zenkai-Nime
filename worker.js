import cheerio from 'cheerio';

const BASE_URL = 'https://animexin.dev';
const HEADERS = {
	'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36',
	'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
	'Accept-Language': 'id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7'
};

async function getPage(url) {
	const response = await fetch(url, { headers: HEADERS });
	const html = await response.text();
	return cheerio.load(html);
}

function normalizeUrl(input) {
	input = String(input || '').trim();
	if (!input) throw new Error('Slug atau URL wajib diisi');
	if (/^https?:\/\//i.test(input)) return input;
	return `${BASE_URL}/${input.replace(/^\/+|\/+$/g, '')}/`;
}

function parseCard($, element) {
	const anchor = $(element).find('a.tip').first();
	if (!anchor.length) return null;

	const url = anchor.attr('href') || '';
	return {
		title: anchor.attr('title') || $(element).find('.tt h2').text().trim(),
		slug: url.replace(BASE_URL, '').replace(/^\/|\/$/g, ''),
		url,
		thumbnail: $(element).find('img').attr('src') || '',
		type: $(element).find('.typez').text().trim(),
		status: $(element).find('.epx').text().trim(),
		subtitle: $(element).find('.sb').text().trim()
	};
}

function parseCards($, selector = '.listupd .bsx') {
	const results = [];
	$(selector).each((_, element) => {
		const item = parseCard($, element);
		if (item) results.push(item);
	});
	return results;
}

async function getLatest(page = 1) {
	page = Math.max(1, parseInt(page, 10) || 1);
	const $ = await getPage(page > 1 ? `${BASE_URL}/page/${page}/` : `${BASE_URL}/`);
	return {
		page,
		hasNext: $('a.next, a.r, .hpage a[href*="page/"]').length > 0,
		results: parseCards($)
	};
}

async function searchAnime(query) {
	query = String(query || '').trim();
	if (!query) throw new Error('Kata kunci pencarian wajib diisi');
	const $ = await getPage(`${BASE_URL}/?s=${encodeURIComponent(query)}`);
	return { query, results: parseCards($, '.bsx') };
}

// --- INI BAGIAN ROUTING API-NYA ---
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname;
    const params = url.searchParams;

    try {
      // 1. Endpoint Anime Terbaru: /latest?page=1
      if (path === '/latest' || path === '/') {
        const page = params.get('page') || 1;
        const data = await getLatest(page);
        return new Response(JSON.stringify(data), {
          headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }
        });
      }

      // 2. Endpoint Pencarian: /search?q=naruto
      if (path === '/search') {
        const query = params.get('q');
        const data = await searchAnime(query);
        return new Response(JSON.stringify(data), {
          headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }
        });
      }

      // Jika path tidak dikenali
      return new Response(JSON.stringify({ error: 'Endpoint tidak ditemukan' }), { 
          status: 404,
          headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }
      });

    } catch (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }
      });
    }
  }
};
