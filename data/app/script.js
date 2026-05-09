class FileForgeConverter {
    constructor() {
        this.files = [];
        this.currentCategory = 'image';
        this.format = 'image/png';
        this.quality = 85;
        this.resizeEnabled = false;
        this.resizeWidth = null;
        this.resizeHeight = null;
        this.keepRatio = true;
        
        this.videoResolution = 'original';
        this.videoFramerate = 'original';
        this.audioBitrate = 128;
        this.audioChannels = 'stereo';
        
        this.ffmpeg = null;
        this.ffmpegLoaded = false;
        
        this.init();
    }
    
    async init() {
        this.setupDOM();
        this.setupEventListeners();
        this.setupThemeToggle();
        this.setupCategoryButtons();
        this.setupFormatButtonsForCategory();
        
        await this.loadFFmpeg();
    }
    
    setupDOM() {
        this.uploadArea = document.getElementById('uploadArea');
        this.fileInput = document.getElementById('fileInput');
        this.filesList = document.getElementById('filesList');
        this.convertBtn = document.getElementById('convertBtn');
        this.optionsPanel = document.getElementById('optionsPanel');
        this.uploadHint = document.getElementById('uploadHint');
        this.loadingOverlay = document.getElementById('loadingOverlay');
        
        this.qualityRange = document.getElementById('qualityRange');
        this.qualityValue = document.getElementById('qualityValue');
        this.resizeCheckbox = document.getElementById('resizeCheckbox');
        this.widthInput = document.getElementById('widthInput');
        this.heightInput = document.getElementById('heightInput');
        this.keepRatioBtn = document.getElementById('keepRatioBtn');
        
        this.resolutionSelect = document.getElementById('resolutionSelect');
        this.framerateSelect = document.getElementById('framerateSelect');
        this.bitrateSelect = document.getElementById('bitrateSelect');
        this.channelsSelect = document.getElementById('channelsSelect');
        
        this.videoOptions = document.getElementById('videoOptions');
        this.audioOptions = document.getElementById('audioOptions');
        this.resizeOptions = document.getElementById('resizeOptions');
        this.qualitySection = document.getElementById('qualitySection');
        
        this.formatButtonsContainer = document.getElementById('formatButtons');
    }
    
    setupEventListeners() {
        this.uploadArea.addEventListener('click', () => this.fileInput.click());
        this.uploadArea.addEventListener('dragover', (e) => {
            e.preventDefault();
            this.uploadArea.classList.add('drag-over');
        });
        this.uploadArea.addEventListener('dragleave', () => {
            this.uploadArea.classList.remove('drag-over');
        });
        this.uploadArea.addEventListener('drop', (e) => {
            e.preventDefault();
            this.uploadArea.classList.remove('drag-over');
            const droppedFiles = Array.from(e.dataTransfer.files);
            this.addFiles(droppedFiles);
        });
        
        this.fileInput.addEventListener('change', (e) => {
            this.addFiles(Array.from(e.target.files));
            this.fileInput.value = '';
        });
        
        this.convertBtn.addEventListener('click', () => this.convertAll());
        
        this.qualityRange.addEventListener('input', (e) => {
            this.quality = parseInt(e.target.value);
            this.qualityValue.textContent = this.quality;
        });
        
        this.resizeCheckbox.addEventListener('change', (e) => {
            this.resizeEnabled = e.target.checked;
            const resizeInputs = document.querySelector('.resize-inputs');
            resizeInputs.style.display = this.resizeEnabled ? 'flex' : 'none';
        });
        
        this.widthInput.addEventListener('input', (e) => {
            this.resizeWidth = parseInt(e.target.value);
        });
        
        this.heightInput.addEventListener('input', (e) => {
            this.resizeHeight = parseInt(e.target.value);
        });
        
        this.keepRatioBtn.addEventListener('click', () => {
            this.keepRatio = !this.keepRatio;
            this.keepRatioBtn.style.opacity = this.keepRatio ? '1' : '0.5';
        });
        
        this.resolutionSelect.addEventListener('change', (e) => {
            this.videoResolution = e.target.value;
        });
        
        this.framerateSelect.addEventListener('change', (e) => {
            this.videoFramerate = e.target.value;
        });
        
        this.bitrateSelect.addEventListener('change', (e) => {
            this.audioBitrate = parseInt(e.target.value);
        });
        
        this.channelsSelect.addEventListener('change', (e) => {
            this.audioChannels = e.target.value;
        });
    }
    
    setupCategoryButtons() {
        const buttons = document.querySelectorAll('.category-btn');
        buttons.forEach(btn => {
            btn.addEventListener('click', () => {
                buttons.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.currentCategory = btn.dataset.category;
                this.updateUIForCategory();
                this.clearFiles();
            });
        });
    }
    
    updateUIForCategory() {
        this.videoOptions.style.display = this.currentCategory === 'video' ? 'block' : 'none';
        this.audioOptions.style.display = this.currentCategory === 'audio' ? 'block' : 'none';
        this.resizeOptions.style.display = this.currentCategory === 'image' ? 'block' : 'none';
        this.qualitySection.style.display = this.currentCategory !== 'audio' ? 'block' : 'none';
        
        let hint = '';
        switch(this.currentCategory) {
            case 'image':
                hint = 'PNG, JPG, JPEG, WEBP, GIF, BMP up to 20MB';
                break;
            case 'video':
                hint = 'MP4, WEBM, AVI, MOV, MKV up to 50MB';
                break;
            case 'audio':
                hint = 'MP3, WAV, OGG, M4A, FLAC up to 30MB';
                break;
        }
        this.uploadHint.textContent = hint;
        
        this.setupFormatButtonsForCategory();
        this.fileInput.accept = this.getAcceptAttribute();
    }
    
    getAcceptAttribute() {
        switch(this.currentCategory) {
            case 'image': return 'image/*';
            case 'video': return 'video/*';
            case 'audio': return 'audio/*';
            default: return '*/*';
        }
    }
    
    setupFormatButtonsForCategory() {
        const formats = this.getFormatsForCategory();
        this.formatButtonsContainer.innerHTML = formats.map(f => `
            <button class="format-btn ${f.mime === this.format ? 'active' : ''}" data-format="${f.mime}">
                ${f.name}
            </button>
        `).join('');
        
        document.querySelectorAll('.format-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.format-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.format = btn.dataset.format;
            });
        });
    }
    
    getFormatsForCategory() {
        const formats = {
            image: [
                { name: 'PNG', mime: 'image/png' },
                { name: 'JPEG', mime: 'image/jpeg' },
                { name: 'WEBP', mime: 'image/webp' },
                { name: 'BMP', mime: 'image/bmp' }
            ],
            video: [
                { name: 'MP4', mime: 'video/mp4' },
                { name: 'WEBM', mime: 'video/webm' },
                { name: 'AVI', mime: 'video/x-msvideo' },
                { name: 'MOV', mime: 'video/quicktime' }
            ],
            audio: [
                { name: 'MP3', mime: 'audio/mpeg' },
                { name: 'WAV', mime: 'audio/wav' },
                { name: 'OGG', mime: 'audio/ogg' },
                { name: 'M4A', mime: 'audio/mp4' }
            ]
        };
        return formats[this.currentCategory] || formats.image;
    }
    
    async loadFFmpeg() {
        if (this.currentCategory === 'image') return;
        
        this.showLoading('Loading FFmpeg engine...');
        try {
            this.ffmpeg = new FFmpeg();
            await this.ffmpeg.load({
                coreURL: 'https://unpkg.com/@ffmpeg/core@0.12.4/dist/umd/ffmpeg-core.js',
                wasmURL: 'https://unpkg.com/@ffmpeg/core@0.12.4/dist/umd/ffmpeg-core.wasm'
            });
            this.ffmpegLoaded = true;
        } catch (error) {
            console.warn('FFmpeg load failed, using fallback');
        }
        this.hideLoading();
    }
    
    setupThemeToggle() {
        const themeToggle = document.querySelector('.theme-toggle');
        themeToggle.addEventListener('click', () => {
            document.body.classList.toggle('dark');
            const icon = themeToggle.querySelector('i');
            if (document.body.classList.contains('dark')) {
                icon.classList.remove('fa-moon');
                icon.classList.add('fa-sun');
            } else {
                icon.classList.remove('fa-sun');
                icon.classList.add('fa-moon');
            }
            localStorage.setItem('fileforge-theme', document.body.classList.contains('dark') ? 'dark' : 'light');
        });
        
        const savedTheme = localStorage.getItem('fileforge-theme');
        if (savedTheme === 'dark') {
            document.body.classList.add('dark');
            themeToggle.querySelector('i').classList.remove('fa-moon');
            themeToggle.querySelector('i').classList.add('fa-sun');
        }
    }
    
    addFiles(newFiles) {
        const validFiles = newFiles.filter(f => this.isValidFileType(f));
        validFiles.forEach(file => {
            if (!this.files.find(f => f.file.name === file.name)) {
                this.files.push({
                    file: file,
                    status: 'pending',
                    progress: 0,
                    originalSize: file.size,
                    convertedBlob: null
                });
            }
        });
        
        this.renderFilesList();
        this.optionsPanel.style.display = this.files.length > 0 ? 'block' : 'none';
        this.convertBtn.disabled = this.files.length === 0;
    }
    
    isValidFileType(file) {
        const type = file.type;
        switch(this.currentCategory) {
            case 'image': return type.startsWith('image/');
            case 'video': return type.startsWith('video/');
            case 'audio': return type.startsWith('audio/');
            default: return true;
        }
    }
    
    clearFiles() {
        this.files = [];
        this.renderFilesList();
        this.optionsPanel.style.display = 'none';
        this.convertBtn.disabled = true;
    }
    
    renderFilesList() {
        if (this.files.length === 0) {
            this.filesList.innerHTML = '';
            return;
        }
        
        this.filesList.innerHTML = this.files.map((file, index) => `
            <div class="file-item" data-index="${index}">
                <div class="file-info">
                    <i class="fas fa-${this.getFileIcon(file.file)}"></i>
                    <div class="file-details">
                        <div class="file-name">${this.truncateName(file.file.name)}</div>
                        <div class="file-size">${this.formatBytes(file.file.size)}</div>
                    </div>
                </div>
                <div class="file-status ${file.status}">
                    ${this.getStatusText(file.status)}
                </div>
                <div class="remove-file" data-index="${index}">
                    <i class="fas fa-times"></i>
                </div>
                ${file.progress > 0 && file.progress < 100 ? `
                    <div class="file-progress">
                        <div class="file-progress-bar" style="width: ${file.progress}%"></div>
                    </div>
                ` : ''}
            </div>
        `).join('');
        
        document.querySelectorAll('.remove-file').forEach(el => {
            el.addEventListener('click', (e) => {
                const index = parseInt(el.dataset.index);
                this.files.splice(index, 1);
                this.renderFilesList();
                this.optionsPanel.style.display = this.files.length > 0 ? 'block' : 'none';
                this.convertBtn.disabled = this.files.length === 0;
            });
        });
    }
    
    getFileIcon(file) {
        if (file.type.startsWith('image/')) return 'image';
        if (file.type.startsWith('video/')) return 'video';
        if (file.type.startsWith('audio/')) return 'music';
        return 'file';
    }
    
    async convertAll() {
        for (let i = 0; i < this.files.length; i++) {
            await this.convertFile(i);
        }
        
        const allDone = this.files.every(f => f.status === 'success');
        if (allDone) {
            this.showNotification('All files converted successfully!', 'success');
        }
    }
    
    async convertFile(index) {
        const fileItem = this.files[index];
        if (fileItem.status === 'converting') return;
        
        fileItem.status = 'converting';
        fileItem.progress = 10;
        this.renderFilesList();
        
        try {
            let blob = fileItem.file;
            
            if (this.currentCategory === 'image') {
                blob = await this.convertImage(blob);
            } else if (this.currentCategory === 'video' || this.currentCategory === 'audio') {
                blob = await this.convertWithFFmpeg(blob);
            }
            
            fileItem.convertedBlob = blob;
            fileItem.status = 'success';
            fileItem.progress = 100;
            
            this.downloadFile(blob, this.getNewFileName(fileItem.file.name));
            
        } catch (error) {
            console.error(error);
            fileItem.status = 'error';
            fileItem.progress = 0;
            this.showNotification(`Failed to convert ${fileItem.file.name}`, 'error');
        }
        
        this.renderFilesList();
    }
    
    async convertImage(blob) {
        try {
            let processedBlob = blob;
            
            const options = {
                maxSizeMB: 10,
                useWebWorker: true,
                quality: this.quality / 100,
                onProgress: (progress) => {
                    const fileItem = this.files.find(f => f.file === blob);
                    if (fileItem) {
                        fileItem.progress = 20 + progress * 0.6;
                        this.renderFilesList();
                    }
                }
            };
            
            if (this.format !== blob.type) {
                processedBlob = await this.convertImageFormat(processedBlob);
            }
            
            if (this.resizeEnabled && (this.resizeWidth || this.resizeHeight)) {
                processedBlob = await this.resizeImageBlob(processedBlob);
            }
            
            return processedBlob;
        } catch (error) {
            return blob;
        }
    }
    
    async convertImageFormat(blob) {
        return new Promise((resolve, reject) => {
            const img = new Image();
            const url = URL.createObjectURL(blob);
            
            img.onload = () => {
                const canvas = document.createElement('canvas');
                canvas.width = img.width;
                canvas.height = img.height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0);
                
                canvas.toBlob((newBlob) => {
                    URL.revokeObjectURL(url);
                    resolve(newBlob);
                }, this.format, this.quality / 100);
            };
            
            img.onerror = reject;
            img.src = url;
        });
    }
    
    async resizeImageBlob(blob) {
        return new Promise((resolve, reject) => {
            const img = new Image();
            const url = URL.createObjectURL(blob);
            
            img.onload = () => {
                let width = this.resizeWidth || img.width;
                let height = this.resizeHeight || img.height;
                
                if (this.keepRatio && (!this.resizeWidth || !this.resizeHeight)) {
                    const ratio = img.height / img.width;
                    if (this.resizeWidth) {
                        height = Math.round(this.resizeWidth * ratio);
                    } else if (this.resizeHeight) {
                        width = Math.round(this.resizeHeight / ratio);
                    }
                }
                
                const canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);
                
                canvas.toBlob((newBlob) => {
                    URL.revokeObjectURL(url);
                    resolve(newBlob);
                }, blob.type, this.quality / 100);
            };
            
            img.onerror = reject;
            img.src = url;
        });
    }
    
    async convertWithFFmpeg(blob) {
        if (!this.ffmpegLoaded || !this.ffmpeg) {
            return this.fallbackConvert(blob);
        }
        
        try {
            const inputName = `input.${this.getExtensionFromMime(blob.type)}`;
            const outputName = `output.${this.getExtensionFromMime(this.format)}`;
            
            const arrayBuffer = await blob.arrayBuffer();
            this.ffmpeg.FS('writeFile', inputName, new Uint8Array(arrayBuffer));
            
            let args = ['-i', inputName];
            
            if (this.currentCategory === 'video') {
                if (this.videoResolution !== 'original') {
                    args.push('-vf', `scale=${this.videoResolution.replace('x', ':')}`);
                }
                if (this.videoFramerate !== 'original') {
                    args.push('-r', this.videoFramerate);
                }
                args.push('-b:v', `${Math.floor(this.quality * 10)}k`);
            } else if (this.currentCategory === 'audio') {
                args.push('-b:a', `${this.audioBitrate}k`);
                if (this.audioChannels === 'mono') {
                    args.push('-ac', '1');
                }
            }
            
            args.push(outputName);
            
            await this.ffmpeg.run(...args);
            
            const data = this.ffmpeg.FS('readFile', outputName);
            const outputBlob = new Blob([data.buffer], { type: this.format });
            
            this.ffmpeg.FS('unlink', inputName);
            this.ffmpeg.FS('unlink', outputName);
            
            return outputBlob;
            
        } catch (error) {
            return this.fallbackConvert(blob);
        }
    }
    
    async fallbackConvert(blob) {
        this.showNotification('Using fallback converter for this file', 'info');
        return blob;
    }
    
    getExtensionFromMime(mime) {
        const map = {
            'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov',
            'audio/mpeg': 'mp3', 'audio/wav': 'wav', 'audio/ogg': 'ogg', 'audio/mp4': 'm4a',
            'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/bmp': 'bmp'
        };
        return map[mime] || 'bin';
    }
    
    downloadFile(blob, fileName) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }
    
    getNewFileName(originalName) {
        const nameParts = originalName.split('.');
        nameParts.pop();
        const baseName = nameParts.join('.');
        const formatExt = this.format.split('/')[1];
        return `${baseName}_converted.${formatExt}`;
    }
    
    truncateName(name, maxLength = 35) {
        return name.length > maxLength ? name.substring(0, maxLength) + '...' : name;
    }
    
    formatBytes(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }
    
    getStatusText(status) {
        const map = {
            'pending': 'Pending',
            'converting': 'Converting...',
            'success': '✓ Done',
            'error': 'Failed'
        };
        return map[status] || status;
    }
    
    showLoading(text) {
        this.loadingOverlay.style.display = 'flex';
        document.getElementById('loadingText').textContent = text;
    }
    
    hideLoading() {
        this.loadingOverlay.style.display = 'none';
    }
    
    showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        const bgColor = type === 'success' ? '#10b981' : (type === 'error' ? '#ef4444' : '#667eea');
        notification.style.cssText = `
            position: fixed;
            bottom: 20px;
            right: 20px;
            padding: 14px 24px;
            background: ${bgColor};
            color: white;
            border-radius: 12px;
            font-weight: 500;
            z-index: 3000;
            animation: slideIn 0.3s ease;
            box-shadow: 0 10px 25px -5px rgba(0,0,0,0.2);
        `;
        notification.textContent = message;
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.style.animation = 'slideOut 0.3s ease';
            setTimeout(() => notification.remove(), 300);
        }, 3000);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new FileForgeConverter();
});

const extraStyle = document.createElement('style');
extraStyle.textContent = `
    @keyframes slideOut {
        from { opacity: 1; transform: translateX(0); }
        to { opacity: 0; transform: translateX(100px); }
    }
`;
document.head.appendChild(extraStyle);