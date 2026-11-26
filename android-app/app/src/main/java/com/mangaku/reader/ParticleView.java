package com.mangaku.reader;

import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.util.AttributeSet;
import android.view.View;

import java.util.Random;

/**
 * Lightweight decorative particles for the loading screen.
 * The view keeps a fixed number of particles and reuses a single Paint.
 */
public class ParticleView extends View {

    private static final int PARTICLE_COUNT = 26;

    private final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Random random = new Random();
    private Particle[] particles;
    private boolean running;
    private long lastFrameNanos;

    private final Runnable frame = new Runnable() {
        @Override
        public void run() {
            if (!running) return;
            long now = System.nanoTime();
            float delta = lastFrameNanos == 0L ? 0f : (now - lastFrameNanos) / 1_000_000_000f;
            lastFrameNanos = now;
            update(Math.min(delta, 0.05f));
            invalidate();
            postInvalidateOnAnimation();
        }
    };

    public ParticleView(Context context) {
        super(context);
    }

    public ParticleView(Context context, AttributeSet attrs) {
        super(context, attrs);
    }

    public ParticleView(Context context, AttributeSet attrs, int defStyleAttr) {
        super(context, attrs, defStyleAttr);
    }

    @Override
    protected void onSizeChanged(int width, int height, int oldWidth, int oldHeight) {
        super.onSizeChanged(width, height, oldWidth, oldHeight);
        if (width <= 0 || height <= 0) return;
        if (particles == null || width != oldWidth || height != oldHeight) {
            createParticles(width, height);
        }
    }

    private void createParticles(int width, int height) {
        particles = new Particle[PARTICLE_COUNT];
        float density = getResources().getDisplayMetrics().density;
        for (int index = 0; index < particles.length; index++) {
            Particle particle = new Particle();
            particle.x = random.nextFloat() * width;
            particle.y = random.nextFloat() * height;
            particle.radius = (0.7f + random.nextFloat() * 1.7f) * density;
            particle.speed = (5f + random.nextFloat() * 14f) * density;
            particle.drift = (random.nextFloat() - 0.5f) * 8f * density;
            particle.phase = random.nextFloat() * (float) (Math.PI * 2);
            particle.alpha = 28 + random.nextInt(55);
            particle.gold = random.nextBoolean();
            particle.line = random.nextInt(7) == 0;
            particles[index] = particle;
        }
    }

    private void update(float delta) {
        if (particles == null || delta <= 0f) return;
        int height = getHeight();
        int width = getWidth();
        for (Particle particle : particles) {
            particle.y -= particle.speed * delta;
            particle.phase += delta * 0.8f;
            particle.x += Math.sin(particle.phase) * particle.drift * delta;

            if (particle.y < -12f) {
                particle.y = height + 12f;
                particle.x = random.nextFloat() * width;
            }
            if (particle.x < -12f) particle.x = width + 12f;
            if (particle.x > width + 12f) particle.x = -12f;
        }
    }

    @Override
    protected void onDraw(Canvas canvas) {
        super.onDraw(canvas);
        if (particles == null) return;
        for (Particle particle : particles) {
            int base = particle.gold ? Color.rgb(232, 178, 92) : Color.rgb(242, 234, 220);
            paint.setColor(base);
            paint.setAlpha(particle.alpha);
            paint.setStrokeWidth(particle.radius * 0.7f);
            if (particle.line) {
                canvas.drawLine(
                        particle.x,
                        particle.y,
                        particle.x,
                        particle.y + particle.radius * 5.5f,
                        paint
                );
            } else {
                canvas.drawCircle(particle.x, particle.y, particle.radius, paint);
            }
        }
    }

    public void resume() {
        if (running) return;
        running = true;
        lastFrameNanos = 0L;
        postInvalidateOnAnimation();
        postOnAnimation(frame);
    }

    public void pause() {
        running = false;
        removeCallbacks(frame);
    }

    @Override
    protected void onAttachedToWindow() {
        super.onAttachedToWindow();
        resume();
    }

    @Override
    protected void onDetachedFromWindow() {
        pause();
        super.onDetachedFromWindow();
    }

    private static class Particle {
        float x;
        float y;
        float radius;
        float speed;
        float drift;
        float phase;
        int alpha;
        boolean gold;
        boolean line;
    }
}
