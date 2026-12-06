---
title: 站点统计
description: 用发布日历、分类饼图和标签玫瑰图查看本站博客的更新与主题分布。
categories:
  - 公告
tags:
  - 公告
cover: assets/cover.svg
date: 2025-04-13
toc: false
---


## 文章发布日历

- 这里展示的是我的文章的**日历统计图📅**～
  日历图展示了我的文章发布频率，让大家直观地看到哪段时间更新比较活跃，也能知道站主到底在不在鸽🐦～

---

{% echarts postCalendar %}
{
  title: {
    text: '文章发布日历 ' + ${(new Date()).getFullYear()},
    left: 'center',
    textStyle: {
      color: cssVars['--grey-6'],
      fontSize: 20,
      fontWeight: 'bold'
    }
  },
  tooltip: {
    formatter: function (p) {
      return p.data[0] + ' : ' + p.data[1] + ' 篇文章';
    }
  },
  visualMap: {
    min: 0,
    max: 10,
    type: 'piecewise',
    orient: 'horizontal',
    left: 'center',
    bottom: 60,
    textStyle: {
        color: cssVars['--text-color'],
        fontSize: 12,
        fontWeight: 'bold',
    },
    textGap: 5,
    pieces: [
        { min: 1, max: 1, color: '#db9dccff', label: '1' },
        { min: 2, max: 2, color: '#c057c2ff', label: '2' },
        { min: 3, max: 3, color: '#a73085ff', label: '3' },
        { min: 4, max: 4, color: '#7c1746ff', label: '4' }
    ],
    itemGap: 15
  },
  calendar: {
    top: 80,
    left: 30,
    right: 30,
    cellSize: (function(){
      const container = document.getElementById('chart-postCalendar');
      const width = container.clientWidth;
      const height = container.clientHeight;
      return [(width - 60) / 54, height / 20];
    })(),
    range: (new Date()).getFullYear().toString(),
    itemStyle: {
      borderWidth: 1,
      borderColor: cssVars['--grey-4'],
      color: cssVars['--grey-2'],
    },
    splitLine: {
        show: true,
        lineStyle: {
            width: 2,
            color: cssVars['--grey-7']
        }
    },
    monthLabel: {
        show: true,
        color: cssVars['--text-color'],
        fontSize: 12,
        fontWeight: 'bold'
    },
    dayLabel: {
        show: true,
        color: cssVars['--text-color'],
        fontSize: 12,
        fontWeight: 'bold'
    }
  },
  series: [{
    type: 'heatmap',
    coordinateSystem: 'calendar',
    data: Object.entries(window.siteData.dates)
      .filter(([date]) => date.startsWith((new Date()).getFullYear().toString()))
      .map(([date, count]) => [date, count])
  }]
}
{% endecharts %}

## 分类标签统计

- 这里展示的是我的网站文章分类和标签的可视化，是本站的**图表小角落🎨**～
  上方的分类统计采用饼图形式，清晰显示了每类文章的数量分布，让你一眼就能看到哪些主题更丰富；下方的标签统计则用环形玫瑰图，根据标签出现的频率拉伸扇区高度，让热门标签一目了然。

---

{% echarts categoryPie %}
{
  title: {
    text: '文章分类统计',
    left: 'center',
    textStyle: {
      color: cssVars['--grey-6'],
      fontSize: 20,
      fontWeight: 'bold'
    }
  },
  legend: {
    type: 'scroll',
    orient: 'horizontal',
    bottom: 28,
    left: 'center',
    textStyle: {
        color: cssVars['--text-color'],
        fontSize: 12
    }
  },
  tooltip: { trigger: 'item' },
  series: [{
    type: 'pie',
    center: ['50%', '44%'],
    radius: '45%',
    data: window.siteData.categories.map(c => ({ name: c.name, value: c.count })),
    label: {
      color: cssVars['--text-color'],
      fontSize: 14,
      fontWeight: 'bold'
    }
  }],
  media: [
    {
      query: { maxWidth: 768 },
      option: {
        legend: {
          bottom: 0,
          textStyle: { fontSize: 10 }
        },
        series: [{
          center: ['50%', '40%'],
          radius: '38%',
          label: { fontSize: 11 }
        }]
      }
    }
  ]
}
{% endecharts %}

{% echarts tagsRose %}
{
  title: {
    text: '文章标签统计',
    left: 'center',
    textStyle: {
      color: cssVars['--grey-6'],
      fontSize: 20,
      fontWeight: 'bold'
    }
  },
  legend: {
    type: 'scroll',
    orient: 'horizontal',
    bottom: 0,
    left: 'center',
    textStyle: {
        color: cssVars['--text-color'],
        fontSize: 12
    }
  },
  tooltip: { trigger: 'item' },
  series: [{
    type: 'pie',
    center: ['50%', '44%'],
    radius: ['16%', '58%'],
    roseType: 'area',
    data: window.siteData.tags.map(t => ({ name: t.name, value: t.count })),
    label: {
      color: cssVars['--text-color'],
      fontSize: 14,
      fontWeight: 'bold'
    }
  }],
  media: [
    {
      query: { maxWidth: 768 },
      option: {
        legend: {
          bottom: 0,
          textStyle: { fontSize: 10 }
        },
        series: [{
          center: ['50%', '40%'],
          radius: ['14%', '50%'],
          label: { fontSize: 11 }
        }]
      }
    }
  ]
}
{% endecharts %}
