export default class mouseEffect {
  constructor() {
    this.canvas = document.querySelector("#projectSection");

    window.addEventListener("DOMContentLoaded", () => {
      this.showImage();
    });
  }

  showImage() {
    if (!this.canvas) return;

    let intervalId = null;
    let mouseInCanvas = false;
    let lastX = 0;
    let lastY = 0;
    let imgWidth = 300;
    let imgHeight = 300;

    const randomRotation = () => {
      return Math.random() * 40 - 20;
    };

    const spawnImage = () => {
      if (!mouseInCanvas) return;
      const img = document.createElement("img");
      img.src = "./public/images/postIt.png";
      img.style.position = "absolute";
      img.style.left = `${lastX}px`;
      img.style.top = `${lastY}px`;
      img.style.width = "400px";
      img.style.height = "400px";
      img.style.pointerEvents = "none";
      img.style.zIndex = 9999;
      img.style.transform = `rotate(${randomRotation()}deg)`;
      this.canvas.appendChild(img);

      setTimeout(() => img.remove(), 5000);
    };

    // Quand la souris bouge dans la zone
    this.canvas.addEventListener("mousemove", (event) => {
      const rect = this.canvas.getBoundingClientRect();
      const image = document.querySelector("img");
      lastX = event.clientX - rect.x - imgWidth / 2;
      lastY = event.clientY - rect.y - imgHeight / 2;
    });

    // Quand la souris entre dans la zone
    this.canvas.addEventListener("mouseenter", () => {
      mouseInCanvas = true;
      if (!intervalId) {
        intervalId = setInterval(() => {
          if (!mouseInCanvas) return;
          if (!this._mouseDownInit) {
            this._mouseDownInit = true;
            this._isMouseDown = false;
            this.canvas.addEventListener("mousedown", (e) => {
              if (e.button === 0) this._isMouseDown = true;
            });
            window.addEventListener("mouseup", () => {
              this._isMouseDown = false;
            });
          }
          if (this._isMouseDown) spawnImage();
        }, 200);
      }
    });

    // Quand la souris sort de la zone
    this.canvas.addEventListener("mouseleave", () => {
      mouseInCanvas = false;
      clearInterval(intervalId);
      intervalId = null;
      lastX = 0;
      lastY = 0;
    });
  }
}