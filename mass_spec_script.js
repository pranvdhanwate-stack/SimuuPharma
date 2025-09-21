document.addEventListener('DOMContentLoaded', () => {
    // --- Element Connections ---
    const canvas = document.getElementById('msChart');
    if (!canvas) { return; } 
    
    const statusText = document.getElementById('statusText');
    const acquireBtn = document.getElementById('acquireBtn');
    const sampleSelect = document.getElementById('sampleSelect');
    const collisionEnergyInput = document.getElementById('collisionEnergy');
    const resolutionInput = document.getElementById('massResolution');

    let msChart = null;

    // --- Scientific Data Library (Referenced from NIST WebBook) ---
    const spectralData = {
        paracetamol: {
            molecularIon: { mz: 151, intensity: 35 },
            fragments: [ { mz: 109, intensity: 100 }, { mz: 80, intensity: 20 }, { mz: 43, intensity: 45 } ]
        },
        caffeine: {
            molecularIon: { mz: 194, intensity: 100 },
            fragments: [ { mz: 109, intensity: 55 }, { mz: 82, intensity: 40 }, { mz: 55, intensity: 35 } ]
        },
        aspirin: {
            molecularIon: { mz: 180, intensity: 5 },
            fragments: [ { mz: 120, intensity: 100 }, { mz: 92, intensity: 50 }, { mz: 43, intensity: 85 } ]
        },
        ibuprofen: {
            molecularIon: { mz: 206, intensity: 15 },
            fragments: [ { mz: 161, intensity: 100 }, { mz: 91, intensity: 30 } ]
        },
        lidocaine: {
            molecularIon: { mz: 234, intensity: 5 },
            fragments: [ { mz: 86, intensity: 100 }, { mz: 58, intensity: 20 } ]
        }
    };

    // --- Data Generation Engine ---
    function generateSpectrumData(sample, params) {
        let allPeaks = [...sample.fragments];
        const energyFactor = 1 - ((params.energy - 10) / 90) * 0.9;
        const molecularIon = { ...sample.molecularIon, intensity: sample.molecularIon.intensity * energyFactor };
        allPeaks.push(molecularIon);

        const maxIntensity = Math.max(...allPeaks.map(p => p.intensity));
        const normalizedPeaks = allPeaks.map(p => ({ mz: p.mz, intensity: (p.intensity / maxIntensity) * 100 }));
        
        return normalizedPeaks.sort((a, b) => a.mz - b.mz);
    }

    // --- Main Execution Workflow ---
    function acquireSpectrum() {
        statusText.textContent = "Acquiring...";
        acquireBtn.disabled = true;

        setTimeout(() => {
            const sampleId = sampleSelect.value;
            const userParams = {
                energy: parseFloat(collisionEnergyInput.value),
                resolution: parseFloat(resolutionInput.value)
            };

            const spectrumPoints = generateSpectrumData(spectralData[sampleId], userParams);
            
            // Set chart data and update
            msChart.data.labels = spectrumPoints.map(p => p.mz);
            msChart.data.datasets[0].data = spectrumPoints.map(p => p.intensity);
            
            const barThickness = userParams.resolution < 2000 ? 5 : (userParams.resolution < 10000 ? 2 : 1);
            msChart.data.datasets[0].barThickness = barThickness;
            
            msChart.update(); // This will trigger the new, smooth animation

            statusText.textContent = "Acquisition Complete";
            acquireBtn.disabled = false;
        }, 500);
    }
    
    // --- Chart.js Setup (with New Animation Configuration) ---
    function initialize() {
        const ctx = canvas.getContext('2d');
        msChart = new Chart(ctx, {
            type: 'bar',
            data: { 
                labels: [], 
                datasets: [{ 
                    label: 'Relative Abundance', 
                    data: [], 
                    backgroundColor: '#00aeff' 
                }] 
            },
            options: {
                maintainAspectRatio: false,
                // --- NEW: Creative Animation Settings ---
                animation: {
                    duration: 1500, // Animation duration in milliseconds
                    easing: 'easeInOutQuart', // A smooth easing function
                    onComplete: () => {
                        // This function runs after the animation is finished
                    }
                },
                scales: {
                    x: { title: { display: true, text: 'Mass-to-Charge Ratio (m/z)', color: '#a0aec0' }, ticks: { color: '#a0aec0' }, grid: { color: 'rgba(74, 85, 104, 0.4)' } },
                    y: { title: { display: true, text: 'Relative Abundance (%)', color: '#a0aec0' }, ticks: { color: '#a0aec0' }, grid: { color: 'rgba(74, 85, 104, 0.4)' }, min: 0, max: 110 }
                },
                plugins: { 
                    legend: { display: false } 
                }
            }
        });
        acquireBtn.addEventListener('click', acquireSpectrum);
    }
    
    initialize();
});