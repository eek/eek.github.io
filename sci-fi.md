---
title: Sci-Fi
layout: default
slug: sci-fi
permalink: /sci-fi/
description: Occasional short sci-fi stories and serials by Radu-Sebastian Amarie (Eek).
ogimage: "/assets/img/og-sci-fi.png"
imgwidth: 1200
imgheight: 630
---

<div class="page-content wc-container">
  <h1>Sci-Fi</h1>
  <p class="category-intro">Occasional short sci-fi stories and serials.</p>

  <div class="posts category-posts">
    {% assign scifi_posts = site.categories['sci-fi'] %}
    {% if scifi_posts.size > 0 %}
      {% for post in scifi_posts %}
      <article class="post">
        <h2 class="post-title">
          <a href="{{ site.baseurl }}{{ post.url }}">{{ post.title }}</a>
        </h2>
        {% if post.subtitle %}
        <p class="post-subtitle">{{ post.subtitle }}</p>
        {% endif %}
        <p class="post-meta">
          <span class="post-date">{{ post.date | date: "%b %-d, %Y" }}</span>
        </p>
        <div class="post-excerpt">
          {{ post.excerpt }}
        </div>
        <p class="read-more">
          <a href="{{ site.baseurl }}{{ post.url }}" title="{{ post.title | escape }}">Read Story &raquo;</a>
        </p>
      </article>
      {% endfor %}
    {% else %}
      <p>Nothing here yet.</p>
    {% endif %}
  </div>

  {% include newsletter.html heading="Get notified when the next part drops" subtext="Occasional sci-fi serials and longer technical notes from eek.ro." %}
</div>
