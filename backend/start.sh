#!/bin/bash

echo "🦞 Demo Chat Backend 启动脚本"
echo "================================"

cd "$(dirname "$0")"

if [ ! -d "venv" ]; then
    echo "📦 创建虚拟环境..."
    python3 -m venv venv
fi

echo "📥 激活虚拟环境..."
source venv/bin/activate

echo "📦 安装依赖..."
pip install -q -r requirements.txt

echo ""
echo "🚀 启动服务..."

python app.py
