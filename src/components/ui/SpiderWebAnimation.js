"use client";
import React, { useEffect, useRef, useState } from "react";

const SpiderWebAnimation = ({
  dotCount = 80,
  maxDistance = 120,
  lineColor = "rgba(59, 130, 246, 0.3)",
  dotColor = "rgba(59, 130, 246, 0.6)",
  backgroundColor = "transparent",
  mouseEffectRadius = 150,
  className = "",
}) => {
  const canvasRef = useRef(null);
  const animationRef = useRef(null);
  const mouseRef = useRef({ x: 0, y: 0 });
  const dotsRef = useRef([]);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });

  // Dot class
  class Dot {
    constructor(x, y, vx, vy) {
      this.x = x;
      this.y = y;
      this.vx = vx;
      this.vy = vy;
      this.originalX = x;
      this.originalY = y;
      this.size = Math.random() * 2 + 1;
    }

    update(canvas, mouse) {
      // Mouse interaction
      const dx = mouse.x - this.x;
      const dy = mouse.y - this.y;
      const distance = Math.sqrt(dx * dx + dy * dy);

      if (distance < mouseEffectRadius) {
        const force = (mouseEffectRadius - distance) / mouseEffectRadius;
        const angle = Math.atan2(dy, dx);
        this.vx -= Math.cos(angle) * force * 0.5;
        this.vy -= Math.sin(angle) * force * 0.5;
      }

      // Update position
      this.x += this.vx;
      this.y += this.vy;

      // Add friction
      this.vx *= 0.99;
      this.vy *= 0.99;

      // Return to original position
      this.vx += (this.originalX - this.x) * 0.01;
      this.vy += (this.originalY - this.y) * 0.01;

      // Boundary check
      if (this.x < 0 || this.x > canvas.width) this.vx *= -1;
      if (this.y < 0 || this.y > canvas.height) this.vy *= -1;

      // Keep within bounds
      this.x = Math.max(0, Math.min(canvas.width, this.x));
      this.y = Math.max(0, Math.min(canvas.height, this.y));
    }

    draw(ctx) {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      ctx.fillStyle = dotColor;
      ctx.fill();
    }
  }

  // Initialize dots
  const initDots = (width, height) => {
    const dots = [];
    for (let i = 0; i < dotCount; i++) {
      dots.push(
        new Dot(
          Math.random() * width,
          Math.random() * height,
          (Math.random() - 0.5) * 2,
          (Math.random() - 0.5) * 2
        )
      );
    }
    return dots;
  };

  // Draw connections between nearby dots
  const drawConnections = (ctx, dots) => {
    for (let i = 0; i < dots.length; i++) {
      for (let j = i + 1; j < dots.length; j++) {
        const dx = dots[i].x - dots[j].x;
        const dy = dots[i].y - dots[j].y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance < maxDistance) {
          const opacity = 1 - distance / maxDistance;
          ctx.beginPath();
          ctx.moveTo(dots[i].x, dots[i].y);
          ctx.lineTo(dots[j].x, dots[j].y);
          ctx.strokeStyle = lineColor.replace(
            "0.3",
            (opacity * 0.3).toString()
          );
          ctx.lineWidth = opacity;
          ctx.stroke();
        }
      }
    }
  };

  // Animation loop
  const animate = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");

    // Clear canvas
    ctx.fillStyle = backgroundColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Update and draw dots
    dotsRef.current.forEach((dot) => {
      dot.update(canvas, mouseRef.current);
      dot.draw(ctx);
    });

    // Draw connections
    drawConnections(ctx, dotsRef.current);

    animationRef.current = requestAnimationFrame(animate);
  };

  // Handle mouse movement
  const handleMouseMove = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    mouseRef.current = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  // Handle resize
  const handleResize = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const parent = canvas.parentElement;
    const width = parent.offsetWidth || window.innerWidth;
    const height = parent.offsetHeight || window.innerHeight;

    canvas.width = width;
    canvas.height = height;
    setDimensions({ width, height });

    // Reinitialize dots for new dimensions
    dotsRef.current = initDots(width, height);
  };

  useEffect(() => {
    // Delay resize to ensure parent has dimensions
    const timer = setTimeout(() => {
      handleResize();
    }, 100);

    // Initialize dots
    if (dimensions.width && dimensions.height) {
      dotsRef.current = initDots(dimensions.width, dimensions.height);
    }

    // Start animation
    animate();

    // Event listeners
    window.addEventListener("resize", handleResize);
    const canvas = canvasRef.current;
    if (canvas) {
      canvas.addEventListener("mousemove", handleMouseMove);
    }

    return () => {
      clearTimeout(timer);
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
      window.removeEventListener("resize", handleResize);
      if (canvas) {
        canvas.removeEventListener("mousemove", handleMouseMove);
      }
    };
  }, []);
  return (
    <div className={`relative overflow-hidden ${className}`}>
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full pointer-events-auto"
        style={{ background: backgroundColor }}
      />
    </div>
  );
};

export default SpiderWebAnimation;
