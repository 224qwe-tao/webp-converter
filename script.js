let rightMode = 'png2jpg';

// 儲存轉換後的圖片數據，格式：{ name: "file.png", data: "data:image/..." }
let leftFiles = [];
let rightFiles = [];

function handleLeftFiles(files) {
    processFiles(files, 'webp', 'png', 'left');
}

function handleRightFiles(files) {
    if (rightMode === 'png2jpg') {
        processFiles(files, 'png', 'jpg', 'right');
    } else {
        processFiles(files, 'jpg', 'png', 'right');
    }
}

function toggleRightMode() {
    const title = document.getElementById('right-title');
    const btnText = document.getElementById('right-btn-text');
    const input = document.getElementById('rightInput');
    const switchBtn = document.querySelector('.switch-btn');
    
    // 清空右側列表和數據，避免混淆
    document.getElementById('right-list').innerHTML = '';
    document.getElementById('right-actions').style.display = 'none';
    rightFiles = [];

    if (rightMode === 'png2jpg') {
        rightMode = 'jpg2png';
        title.innerText = "JPG → PNG";
        btnText.innerText = "選擇 JPG 圖片";
        switchBtn.innerText = "⇄ 切換為 PNG to JPG";
        input.accept = "image/jpeg, image/jpg";
    } else {
        rightMode = 'png2jpg';
        title.innerText = "PNG → JPG";
        btnText.innerText = "選擇 PNG 圖片";
        switchBtn.innerText = "⇄ 切換為 JPG to PNG";
        input.accept = "image/png";
    }
}

// 增加 side 參數 ('left' 或 'right')
function processFiles(files, expectedFormat, targetFormat, side) {
    Array.from(files).forEach(file => {
        if (expectedFormat === 'webp' && !file.type.includes('webp')) return;
        if (expectedFormat === 'png' && !file.type.includes('png')) return;
        if (expectedFormat === 'jpg' && !file.type.includes('jpeg') && !file.type.includes('jpg')) return;

        const reader = new FileReader();
        reader.onload = function(e) {
            const img = new Image();
            img.onload = function() {
                convertImage(img, file.name, targetFormat, side);
            };
            img.src = e.target.result;
        };
        reader.readAsDataURL(file);
    });
}

function convertImage(img, fileName, format, side) {
    const canvas = document.createElement('canvas');
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext('2d');
    
    if (format === 'jpg' || format === 'jpeg') {
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    
    ctx.drawImage(img, 0, 0);

    let mimeType = format === 'png' ? 'image/png' : 'image/jpeg';
    const quality = 0.9; 
    const dataUrl = canvas.toDataURL(mimeType, quality);
    
    // 計算新檔名
    const namePart = fileName.substring(0, fileName.lastIndexOf('.')) || fileName;
    const newName = namePart + '.' + format;

    // 將數據存入對應陣列
    const fileData = { name: newName, data: dataUrl };
    if (side === 'left') {
        leftFiles.push(fileData);
        document.getElementById('left-actions').style.display = 'flex'; // 顯示按鈕
        createListItem(dataUrl, newName, 'left-list');
    } else {
        rightFiles.push(fileData);
        document.getElementById('right-actions').style.display = 'flex'; // 顯示按鈕
        createListItem(dataUrl, newName, 'right-list');
    }
}

function createListItem(dataUrl, fileName, listId) {
    const list = document.getElementById(listId);
    
    const div = document.createElement('div');
    div.className = 'image-item';

    const img = document.createElement('img');
    img.src = dataUrl;

    const nameSpan = document.createElement('span');
    nameSpan.innerText = fileName;

    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = fileName;
    link.className = 'download-link';
    link.innerText = 'Download';

    div.appendChild(img);
    div.appendChild(nameSpan);
    div.appendChild(link);
    
    list.appendChild(div);
}

function clearAll() {
    document.getElementById('left-list').innerHTML = '';
    document.getElementById('right-list').innerHTML = '';
    document.getElementById('leftInput').value = '';
    document.getElementById('rightInput').value = '';
    
    // 清空數據陣列
    leftFiles = [];
    rightFiles = [];
    
    // 隱藏按鈕區
    document.getElementById('left-actions').style.display = 'none';
    document.getElementById('right-actions').style.display = 'none';
}

// === 新增功能：批量下載 ===

// 1. 下載所有圖片 (個別檔案)
function downloadAll(side) {
    const files = side === 'left' ? leftFiles : rightFiles;
    if (files.length === 0) return alert('沒有可下載的圖片');

    files.forEach(file => {
        const link = document.createElement('a');
        link.href = file.data;
        link.download = file.name;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    });
}

// 2. 下載 ZIP
function downloadZip(side) {
    const files = side === 'left' ? leftFiles : rightFiles;
    if (files.length === 0) return alert('沒有可下載的圖片');

    const zip = new JSZip();
    
    // 將檔案加入 ZIP
    files.forEach(file => {
        // dataUrl 格式為 "data:image/png;base64,....."
        // 我們需要去掉逗號前的部分
        const base64Data = file.data.split(',')[1];
        zip.file(file.name, base64Data, {base64: true});
    });

    // 生成並下載
    zip.generateAsync({type:"blob"})
    .then(function(content) {
        // 創建臨時下載鏈接
        const link = document.createElement('a');
        link.href = URL.createObjectURL(content);
        link.download = `images_${side}_${new Date().getTime()}.zip`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    });
}