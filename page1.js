// Page 1 specific JavaScript - Weed Detection

document.addEventListener('DOMContentLoaded', function() {
    const imageInput = document.getElementById('imageInput');
    const imagePreview = document.getElementById('imagePreview');
    const analyzeBtn = document.getElementById('analyzeBtn');
    const resetBtn = document.getElementById('resetBtn');
    const resultsSection = document.getElementById('resultsSection');
    const heatmapCanvas = document.getElementById('heatmapCanvas');
    const coordinatesBody = document.getElementById('coordinatesBody');

    let selectedImage = null;

    // Handle image upload
    if (imageInput) {
        imageInput.addEventListener('change', function(e) {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = function(event) {
                    selectedImage = event.target.result;
                    imagePreview.innerHTML = `<img src="${selectedImage}" alt="Preview">`;
                    analyzeBtn.style.display = 'inline-block';
                    resetBtn.style.display = 'inline-block';
                };
                reader.readAsDataURL(file);
            }
        });
    }

    // Drag and drop functionality
    const uploadCard = document.querySelector('.upload-card');
    if (uploadCard) {
        uploadCard.addEventListener('dragover', function(e) {
            e.preventDefault();
            uploadCard.style.borderColor = '#2d8659';
            uploadCard.style.background = '#f0f7f3';
        });

        uploadCard.addEventListener('dragleave', function(e) {
            e.preventDefault();
            uploadCard.style.borderColor = '#6bb88a';
            uploadCard.style.background = 'white';
        });

        uploadCard.addEventListener('drop', function(e) {
            e.preventDefault();
            uploadCard.style.borderColor = '#6bb88a';
            uploadCard.style.background = 'white';
            
            const file = e.dataTransfer.files[0];
            if (file && file.type.startsWith('image/')) {
                const reader = new FileReader();
                reader.onload = function(event) {
                    selectedImage = event.target.result;
                    imagePreview.innerHTML = `<img src="${selectedImage}" alt="Preview">`;
                    analyzeBtn.style.display = 'inline-block';
                    resetBtn.style.display = 'inline-block';
                };
                reader.readAsDataURL(file);
            }
        });
    }

    // Analyze button
    if (analyzeBtn) {
        analyzeBtn.addEventListener('click', function() {
            if (!selectedImage) {
                showNotification('Please select an image first', 'error');
                return;
            }

            analyzeBtn.textContent = 'Analyzing...';
            analyzeBtn.disabled = true;

            // Simulate analysis (replace with actual API call)
            setTimeout(() => {
                simulateAnalysis();
                analyzeBtn.textContent = 'Analyze Image';
                analyzeBtn.disabled = false;
            }, 2000);
        });
    }

    // Reset button
    if (resetBtn) {
        resetBtn.addEventListener('click', function() {
            imageInput.value = '';
            imagePreview.innerHTML = '';
            selectedImage = null;
            resultsSection.style.display = 'none';
            analyzeBtn.style.display = 'none';
            resetBtn.style.display = 'none';
            coordinatesBody.innerHTML = '';
        });
    }

    // Simulate analysis results
    function simulateAnalysis() {
        // Generate random but realistic data
        const weedCount = Math.floor(Math.random() * 30) + 5;
        const density = (Math.random() * 30 + 5).toFixed(1);
        const growthHeight = Math.floor(Math.random() * 10) + 15;
        const ecoscore = (Math.random() * 2 + 7).toFixed(1);

        // Update result cards
        document.getElementById('weedCount').textContent = weedCount;
        document.getElementById('density').textContent = density + '%';
        document.getElementById('growthHeight').textContent = growthHeight + ' cm';
        document.getElementById('ecoscore').textContent = ecoscore;

        // Generate coordinates
        generateCoordinates(weedCount);

        // Generate heatmap
        generateHeatmap();

        // Show results
        resultsSection.style.display = 'block';
        resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });

        showNotification('Analysis completed successfully!', 'success');
    }

    // Generate random coordinates
    function generateCoordinates(count) {
        coordinatesBody.innerHTML = '';
        for (let i = 1; i <= count; i++) {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${i}</td>
                <td>${Math.floor(Math.random() * 800)}</td>
                <td>${Math.floor(Math.random() * 600)}</td>
                <td>${Math.floor(Math.random() * 50) + 20}</td>
                <td>${Math.floor(Math.random() * 50) + 20}</td>
                <td>${(Math.random() * 0.3 + 0.7).toFixed(2)}</td>
            `;
            coordinatesBody.appendChild(row);
        }
    }

    // Generate heatmap visualization
    function generateHeatmap() {
        const ctx = heatmapCanvas.getContext('2d');
        const width = heatmapCanvas.width = heatmapCanvas.offsetWidth;
        const height = heatmapCanvas.height = 400;

        // Clear canvas
        ctx.clearRect(0, 0, width, height);

        // Create gradient background
        const gradient = ctx.createLinearGradient(0, 0, width, height);
        gradient.addColorStop(0, '#e8f5e9');
        gradient.addColorStop(1, '#c8e6c9');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, width, height);

        // Draw heatmap points
        const pointCount = parseInt(document.getElementById('weedCount').textContent) || 10;
        for (let i = 0; i < pointCount; i++) {
            const x = Math.random() * width;
            const y = Math.random() * height;
            const radius = Math.random() * 50 + 20;
            
            // Create radial gradient for heat point
            const heatGradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
            heatGradient.addColorStop(0, 'rgba(244, 67, 54, 0.8)');
            heatGradient.addColorStop(0.5, 'rgba(255, 152, 0, 0.4)');
            heatGradient.addColorStop(1, 'rgba(255, 152, 0, 0)');
            
            ctx.fillStyle = heatGradient;
            ctx.beginPath();
            ctx.arc(x, y, radius, 0, Math.PI * 2);
            ctx.fill();
        }

        // Add grid lines
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.1)';
        ctx.lineWidth = 1;
        for (let i = 0; i <= 10; i++) {
            const x = (width / 10) * i;
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, height);
            ctx.stroke();
            
            const y = (height / 10) * i;
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(width, y);
            ctx.stroke();
        }
    }
});
