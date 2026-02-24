// services/pdfService.js

// --- BẮT ĐẦU ĐOẠN BYPASS CANVAS ---
// "Lừa" PDF.js rằng môi trường này đã có sẵn API đồ hoạ,
// giúp không cần phải cài thư viện 'canvas' lỗi thời trên Windows.
if (typeof global.DOMMatrix === 'undefined') {
    global.DOMMatrix = class DOMMatrix { constructor() {} };
}
if (typeof global.Path2D === 'undefined') {
    global.Path2D = class Path2D {};
}
// --- KẾT THÚC ĐOẠN BYPASS ---

const pdfjsLib = require('pdfjs-dist/legacy/build/pdf.js');

/**
 * Hàm quét file PDF và tìm kiếm các đoạn văn bản liên quan
 * @param {Buffer} buffer - Dữ liệu file PDF dạng byte array
 * @param {String} query - Đoạn text người dùng bôi đen
 */
async function findTextInPdf(buffer, query) {
    const results = [];
    
    // Đọc file PDF từ Buffer
    const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
    const pdf = await loadingTask.promise;
    const numPages = pdf.numPages;

    const queryLower = query.toLowerCase().trim();

    // Duyệt qua từng trang PDF
    for (let i = 1; i <= numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        
        // Lấy kích thước thật của trang
        const viewport = page.getViewport({ scale: 1.0 });

        // Nối toàn bộ chữ trong trang thành 1 chuỗi dài để tìm kiếm
        let fullPageText = "";
        textContent.items.forEach(item => {
            fullPageText += item.str + " ";
        });

        // Tìm vị trí chuỗi (Thuật toán basic matching)
        const matchIndex = fullPageText.toLowerCase().indexOf(queryLower);

        if (matchIndex !== -1) {
            // Tìm đối tượng text cụ thể chứa từ khóa để lấy tọa độ
            const matchedItem = textContent.items.find(item => 
                item.str.toLowerCase().includes(queryLower.split(' ')[0])
            );

            if (matchedItem) {
                // PDF.js transform array: [scaleX, skewY, skewX, scaleY, tx, ty]
                const tx = matchedItem.transform[4]; 
                const ty = matchedItem.transform[5];
                const width = matchedItem.width;
                const height = matchedItem.height;

                // Quy đổi toạ độ pixel sang phần trăm (%) để Frontend có thể Jump chuẩn xác
                // Gốc toạ độ Y của PDF nằm ở DƯỚI CÙNG (bottom-left), cần đảo ngược lại
                const leftPercent = (tx / viewport.width) * 100;
                const topPercent = ((viewport.height - ty - height) / viewport.height) * 100;
                const widthPercent = (width / viewport.width) * 100;
                const heightPercent = (height / viewport.height) * 100;

                // Tạo đoạn trích dẫn ngắn (snippet)
                const startSnippet = Math.max(0, matchIndex - 30);
                const endSnippet = Math.min(fullPageText.length, matchIndex + queryLower.length + 30);
                const snippet = "..." + fullPageText.substring(startSnippet, endSnippet).trim() + "...";

                results.push({
                    pageNumber: i,
                    snippet: snippet,
                    area: {
                        pageIndex: i - 1,
                        left: Math.max(0, leftPercent),
                        top: Math.max(0, topPercent),
                        width: Math.min(100, Math.max(10, widthPercent)),
                        height: Math.max(2, heightPercent)
                    }
                });
            }
        }
    }
    
    return results;
}

module.exports = { findTextInPdf };