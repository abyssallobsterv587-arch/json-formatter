// JSON Formatter & Validator - Main Application Logic

class JSONFormatter {
    constructor() {
        // DOM Elements
        this.inputEditor = document.getElementById('input-editor');
        this.outputEditor = document.getElementById('output-editor');
        this.formatBtn = document.getElementById('format-btn');
        this.copyBtn = document.getElementById('copy-btn');
        this.downloadBtn = document.getElementById('download-btn');
        this.pasteBtn = document.getElementById('paste-btn');
        this.clearBtn = document.getElementById('clear-btn');
        this.sampleBtn = document.getElementById('sample-btn');
        this.freeTrialBtn = document.getElementById('free-trial-btn');
        this.gumroadBtn = document.getElementById('gumroad-btn');
        
        // Settings elements
        this.prettyPrint = document.getElementById('pretty-print');
        this.sortKeys = document.getElementById('sort-keys');
        this.validateOnly = document.getElementById('validate-only');
        this.indentSize = document.getElementById('indent-size');
        this.themeSelect = document.getElementById('theme-select');
        
        // Stats elements
        this.sizeStat = document.getElementById('size-stat');
        this.linesStat = document.getElementById('lines-stat');
        this.depthStat = document.getElementById('depth-stat');
        this.keysStat = document.getElementById('keys-stat');
        
        // Validation element
        this.validationResult = document.getElementById('validation-result');
        
        // Initialize
        this.init();
    }
    
    init() {
        // Load saved data
        this.loadFromStorage();
        
        // Event listeners
        this.formatBtn.addEventListener('click', () => this.formatJSON());
        this.copyBtn.addEventListener('click', () => this.copyOutput());
        this.downloadBtn.addEventListener('click', () => this.downloadJSON());
        this.pasteBtn.addEventListener('click', () => this.pasteFromClipboard());
        this.clearBtn.addEventListener('click', () => this.clearInput());
        this.sampleBtn.addEventListener('click', () => this.loadSample());
        this.freeTrialBtn.addEventListener('click', () => this.showFreeTrial());
        this.gumroadBtn.addEventListener('click', () => this.openGumroad());
        
        // Real-time formatting on input
        this.inputEditor.addEventListener('input', () => {
            this.updateStats();
            this.saveToStorage();
            
            // Auto-format if enabled
            if (this.prettyPrint.checked && !this.validateOnly.checked) {
                setTimeout(() => this.formatJSON(), 300);
            }
        });
        
        // Settings change listeners
        this.prettyPrint.addEventListener('change', () => this.formatJSON());
        this.sortKeys.addEventListener('change', () => this.formatJSON());
        this.validateOnly.addEventListener('change', () => this.formatJSON());
        this.indentSize.addEventListener('change', () => this.formatJSON());
        this.themeSelect.addEventListener('change', (e) => this.changeTheme(e.target.value));
        
        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            // Ctrl+Enter to format
            if (e.ctrlKey && e.key === 'Enter') {
                e.preventDefault();
                this.formatJSON();
            }
            // Ctrl+Shift+L to load sample
            if (e.ctrlKey && e.shiftKey && e.key === 'L') {
                e.preventDefault();
                this.loadSample();
            }
            // Ctrl+Shift+C to copy
            if (e.ctrlKey && e.shiftKey && e.key === 'C') {
                e.preventDefault();
                this.copyOutput();
            }
        });
        
        // Apply initial theme
        this.changeTheme(this.themeSelect.value);
        
        // Initial stats update
        this.updateStats();
    }
    
    formatJSON() {
        const input = this.inputEditor.value.trim();
        
        if (!input) {
            this.showValidation('Please enter JSON to format', 'info');
            this.outputEditor.textContent = '';
            return;
        }
        
        try {
            // Parse JSON
            const parsed = JSON.parse(input);
            
            // Calculate stats
            this.calculateStats(parsed);
            
            if (this.validateOnly.checked) {
                // Validation only mode
                this.showValidation('✅ JSON is valid!', 'success');
                this.outputEditor.textContent = 'Validation passed. JSON is syntactically correct.';
            } else {
                // Formatting mode
                const indent = this.indentSize.value === '\\t' ? '\t' : parseInt(this.indentSize.value);
                const space = this.indentSize.value === '\\t' ? '\t' : ' ';
                
                let formatted;
                if (this.sortKeys.checked) {
                    formatted = JSON.stringify(parsed, this.sorter(), indent);
                } else {
                    formatted = JSON.stringify(parsed, null, indent);
                }
                
                // Apply syntax highlighting
                this.outputEditor.innerHTML = this.syntaxHighlight(formatted);
                this.showValidation('✅ JSON formatted successfully!', 'success');
            }
            
        } catch (error) {
            // Show error
            this.showValidation(`❌ Error: ${error.message}`, 'error');
            this.outputEditor.textContent = error.toString();
        }
    }
    
    sorter() {
        return (key, value) => {
            if (value && typeof value === 'object' && !Array.isArray(value)) {
                return Object.keys(value).sort().reduce((sorted, key) => {
                    sorted[key] = value[key];
                    return sorted;
                }, {});
            }
            return value;
        };
    }
    
    syntaxHighlight(json) {
        // Add syntax highlighting to JSON
        json = json.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        
        return json.replace(/("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+-]?\d+)?)/g, (match) => {
            let cls = 'json-number';
            
            if (/^"/.test(match)) {
                if (/:$/.test(match)) {
                    cls = 'json-key';
                    match = match.replace(/:$/, '<span class="json-punctuation">:</span>');
                } else {
                    cls = 'json-string';
                }
            } else if (/true|false/.test(match)) {
                cls = 'json-boolean';
            } else if (/null/.test(match)) {
                cls = 'json-null';
            }
            
            return `<span class="${cls}">${match}</span>`;
        });
    }
    
    copyOutput() {
        const text = this.outputEditor.textContent;
        
        if (!text || text.includes('Validation passed') || text.includes('Error:')) {
            this.showValidation('Nothing to copy', 'info');
            return;
        }
        
        navigator.clipboard.writeText(text)
            .then(() => this.showValidation('✅ Copied to clipboard!', 'success'))
            .catch(err => {
                console.error('Copy failed:', err);
                this.showValidation('❌ Failed to copy', 'error');
            });
    }
    
    downloadJSON() {
        const text = this.outputEditor.textContent;
        
        if (!text || text.includes('Validation passed') || text.includes('Error:')) {
            this.showValidation('Nothing to download', 'info');
            return;
        }
        
        const blob = new Blob([text], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `formatted-${Date.now()}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        this.showValidation('✅ Downloaded successfully!', 'success');
    }
    
    pasteFromClipboard() {
        navigator.clipboard.readText()
            .then(text => {
                this.inputEditor.value = text;
                this.updateStats();
                this.saveToStorage();
                this.formatJSON();
                this.showValidation('✅ Pasted from clipboard!', 'success');
            })
            .catch(err => {
                console.error('Paste failed:', err);
                this.showValidation('❌ Failed to paste. Please paste manually.', 'error');
            });
    }
    
    clearInput() {
        this.inputEditor.value = '';
        this.outputEditor.textContent = '';
        this.updateStats();
        this.saveToStorage();
        this.showValidation('Cleared', 'info');
    }
    
    loadSample() {
        const sample = {
            "application": "JSON Formatter & Validator",
            "version": "1.0.0",
            "description": "A beautiful tool for formatting and validating JSON data",
            "features": [
                "Real-time formatting",
                "Syntax validation",
                "Multiple themes",
                "Keyboard shortcuts",
                "Local storage",
                "Clipboard integration"
            ],
            "statistics": {
                "users": 15000,
                "rating": 4.8,
                "uptime": "99.9%"
            },
            "pricing": {
                "free": {
                    "features": ["Basic formatting", "Validation", "Copy/download"],
                    "limits": "None"
                },
                "pro": {
                    "price": 9.99,
                    "features": ["JSON Schema", "Batch processing", "API testing", "Advanced themes"],
                    "billing": "one-time"
                }
            },
            "metadata": {
                "created": "2026-02-28",
                "updated": "2026-02-28",
                "license": "MIT"
            }
        };
        
        this.inputEditor.value = JSON.stringify(sample, null, 2);
        this.updateStats();
        this.saveToStorage();
        this.formatJSON();
        this.showValidation('✅ Sample loaded!', 'success');
    }
    
    updateStats() {
        const text = this.inputEditor.value;
        const size = new Blob([text]).size;
        const lines = text.split('\n').length;
        
        this.sizeStat.textContent = this.formatBytes(size);
        this.linesStat.textContent = lines;
        
        // Try to parse for deeper stats
        try {
            const parsed = JSON.parse(text);
            const { depth, keys } = this.calculateObjectStats(parsed);
            this.depthStat.textContent = depth;
            this.keysStat.textContent = keys;
        } catch {
            this.depthStat.textContent = '0';
            this.keysStat.textContent = '0';
        }
    }
    
    calculateStats(parsed) {
        const { depth, keys } = this.calculateObjectStats(parsed);
        this.depthStat.textContent = depth;
        this.keysStat.textContent = keys;
        
        const text = JSON.stringify(parsed);
        const size = new Blob([text]).size;
        const lines = text.split('\n').length;
        
        this.sizeStat.textContent = this.formatBytes(size);
        this.linesStat.textContent = lines;
    }
    
    calculateObjectStats(obj, currentDepth = 0) {
        if (typeof obj !== 'object' || obj === null) {
            return { depth: currentDepth, keys: 0 };
        }
        
        let maxDepth = currentDepth + 1;
        let totalKeys = 0;
        
        if (Array.isArray(obj)) {
            totalKeys = obj.length;
            for (const item of obj) {
                const { depth: childDepth, keys: childKeys } = this.calculateObjectStats(item, currentDepth + 1);
                maxDepth = Math.max(maxDepth, childDepth);
                totalKeys += childKeys;
            }
        } else {
            const keys = Object.keys(obj);
            totalKeys = keys.length;
            for (const key of keys) {
                const { depth: childDepth, keys: childKeys } = this.calculateObjectStats(obj[key], currentDepth + 1);
                maxDepth = Math.max(maxDepth, childDepth);
                totalKeys += childKeys;
            }
        }
        
        return { depth: maxDepth, keys: totalKeys };
    }
    
    showValidation(message, type) {
        const types = {
            success: { icon: 'fa-check-circle', color: '#10b981', bg: '#d1fae5' },
            error: { icon: 'fa-times-circle', color: '#ef4444', bg: '#fee2e2' },
            info: { icon: 'fa-info-circle', color: '#3b82f6', bg: '#dbeafe' }
        };
        
        const config = types[type] || types.info;
        
        this.validationResult.innerHTML = `
            <div class="validation-header">
                <i class="fas ${config.icon}" style="color: ${config.color}"></i>
                <span>${message}</span>
            </div>
        `;
        this.validationResult.style.background = config.bg;
        this.validationResult.style.borderLeftColor = config.color;
    }
    
    changeTheme(theme) {
        document.body.classList.remove('theme-dark', 'theme-monokai');
        if (theme !== 'light') {
            document.body.classList.add(`theme-${theme}`);
        }
        
        // Update editor background based on theme
        const editors = [this.inputEditor, this.outputEditor];
        editors.forEach(editor => {
            if (editor) {
                if (theme === 'dark') {
                    editor.style.backgroundColor = '#2d3748';
                    editor.style.color = '#f7fafc';
                } else if (theme === 'monokai') {
                    editor.style.backgroundColor = '#272822';
                    editor.style.color = '#f8f8f2';
                } else {
                    editor.style.backgroundColor = '#fafafa';
                    editor.style.color = '#333';
                }
            }
        });
    }
    
    saveToStorage() {
        const data = {
            json: this.inputEditor.value,
            prettyPrint: this.prettyPrint.checked,
            sortKeys: this.sortKeys.checked,
            validateOnly: this.validateOnly.checked,
            indentSize: this.indentSize.value,
            theme: this.themeSelect.value
        };
        localStorage.setItem('jsonFormatterData', JSON.stringify(data));
    }
    
    loadFromStorage() {
        const saved = localStorage.getItem('jsonFormatterData');
        if (saved) {
            try {
                const data = JSON.parse(saved);
                this.inputEditor.value = data.json || '';
                this.prettyPrint.checked = data.prettyPrint !== false;
                this.sortKeys.checked = data.sortKeys || false;
                this.validateOnly.checked = data.validateOnly || false;
                this.indentSize.value = data.indentSize || '4';
                this.themeSelect.value = data.theme || 'light';
                
                // Apply loaded theme
                this.changeTheme(this.themeSelect.value);
                
                // Format if there's content
                if (data.json && this.prettyPrint.checked) {
                    setTimeout(() => this.formatJSON(), 100);
                }
            } catch (e) {
                console.error('Failed to load saved data:', e);
            }
        }
    }
    
    showFreeTrial() {
        this.showValidation('🎉 You are using the free version! Pro features available on Gumroad.', 'info');
        setTimeout(() => {
            window.open('https://lobstervortex.gumroad.com/l/json-formatter-pro', '_blank');
        }, 1500);
    }
    
    openGumroad() {
        window.open('https://lobstervortex.gumroad.com/l/json-formatter-pro', '_blank');
    }
    
    formatBytes(bytes) {
        if (bytes === 0) return '0 B';
        const k = 1024;
        const sizes = ['B', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }
}

// Initialize application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new JSONFormatter();
});

// Service worker registration for PWA (optional)
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js').catch(error => {
            console.log('ServiceWorker registration failed:', error);
        });
    });
}