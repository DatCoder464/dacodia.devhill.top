async function createShader(gl, type, source) {

    let fragmentShader = gl.createShader(type);

    gl.shaderSource(fragmentShader, source);
    gl.compileShader(fragmentShader);

    if (!gl.getShaderParameter(fragmentShader, gl.COMPILE_STATUS)) {
        console.error('Fragment shader compilation error:', gl.getShaderInfoLog(fragmentShader));
        gl.deleteShader(fragmentShader);
        return null;
    }

    return fragmentShader;
}

function createProgram(gl, vertexShader, fragmentShader) {
    let program = gl.createProgram();
    gl.attachShader(program, fragmentShader);
    gl.attachShader(program, vertexShader);
    gl.linkProgram(program);
    let success = gl.getProgramParameter(program, gl.LINK_STATUS);

    if (!success) {
        console.log(gl.getProgramInfoLog(program));
        gl.deleteProgram(program);
        return null;
    }

    return program;
}

function resizeCanvasToDisplaySize(canvas) {
    // Lookup the size the browser is displaying the canvas in CSS pixels.
    let displayWidth  = canvas.clientWidth * 2.0;
    let displayHeight = canvas.clientHeight * 2.0;

    // Check if the canvas is not the same size.
    let needResize = canvas.width  !== displayWidth ||
        canvas.height !== displayHeight;

    if (needResize) {
        // Make the canvas the same size
        canvas.width  = displayWidth;
        canvas.height = displayHeight;
    }

    return needResize;
}

async function main() {
    let canvas = document.getElementById("c");
    let gl = canvas.getContext('webgl2');

    let fragmentSource = "#version 300 es\n" +
        "\n" +
        "#define S(a,b,t) smoothstep(a,b,t)\n" +
        "\n" +
        "precision mediump float;\n" +
        "\n" +
        "uniform float u_time;\n" +
        "uniform vec2 u_resolution;\n" +
        "\n" +
        "out vec4 fragColor;\n" +
        "\n" +
        "float character(int n, vec2 p) {\n" +
        "    p = floor(p*vec2(-4.0, 4.0) + vec2(2.5));\n" +
        "    if (clamp(p.x, 0.0, 4.0) == p.x) {\n" +
        "        if (clamp(p.y, 0.0, 4.0) == p.y) {\n" +
        "            int a = int(p.x) + 5 * int(p.y);\n" +
        "            float shift = float(n) * pow(2.0, float(a));\n" +
        "            if (((n >> a) & 1) == 1) return 1.0;\n" +
        "        }\n" +
        "    }\n" +
        "    return 0.0;\n" +
        "}\n" +
        "\n" +
        "\n" +
        "\n" +
        "mat2 Rot(float a)\n" +
        "{\n" +
        "    float s = sin(a);\n" +
        "    float c = cos(a);\n" +
        "    return mat2(c, -s, s, c);\n" +
        "}\n" +
        "\n" +
        "//vec3 noise(vec2 uv) {\n" +
        "//\n" +
        "//    // Time-based variables for smooth animation\n" +
        "//    float t = u_time * 1.5;\n" +
        "//    float t1 = sin(t) * 0.5 + 0.5;\n" +
        "//    float t2 = cos(t) * 0.5 + 0.5;\n" +
        "//\n" +
        "//    // Color components\n" +
        "//    float r = sin(2.0 * uv.x + t1) * 0.5 + 0.5;\n" +
        "//    float g = cos(3.0 * uv.y + t2) * 0.5 + 0.5;\n" +
        "//    float b = sin(4.0 * (uv.x + uv.y) + t1 + t2) * 0.5 + 0.5;\n" +
        "//\n" +
        "//    vec3 color = vec3(r, g, b);\n" +
        "//    vec3 background = vec3(0.18431372549);\n" +
        "//\n" +
        "//    float alpha = pow(uv.y, 1.5);\n" +
        "//\n" +
        "//    return (color * alpha) + (background * (1.0 - alpha));\n" +
        "//}\n" +
        "\n" +
        "vec2 hash( vec2 p )\n" +
        "{\n" +
        "    p = vec2( dot(p,vec2(2127.1,81.17)), dot(p,vec2(1269.5,283.37)) );\n" +
        "    return fract(sin(p)*43758.5453);\n" +
        "}\n" +
        "\n" +
        "float noise(vec2 p )\n" +
        "{\n" +
        "    vec2 i = floor( p );\n" +
        "    vec2 f = fract( p );\n" +
        "\n" +
        "    vec2 u = f*f*(3.0-2.0*f);\n" +
        "\n" +
        "    float n = mix( mix( dot( -1.0+2.0*hash( i + vec2(0.0,0.0) ), f - vec2(0.0,0.0) ),\n" +
        "                        dot( -1.0+2.0*hash( i + vec2(1.0,0.0) ), f - vec2(1.0,0.0) ), u.x),\n" +
        "                   mix( dot( -1.0+2.0*hash( i + vec2(0.0,1.0) ), f - vec2(0.0,1.0) ),\n" +
        "                        dot( -1.0+2.0*hash( i + vec2(1.0,1.0) ), f - vec2(1.0,1.0) ), u.x), u.y);\n" +
        "    return 0.5 + 0.5*n;\n" +
        "}\n" +
        "\n" +
        "vec3 heading(vec2 uv) {\n" +
        "    float d = -u_time * 0.5;\n" +
        "    float a = 0.0;\n" +
        "    for (float i = 0.0; i < 4.0; ++i) {\n" +
        "        a += cos(i - d - a * uv.x);\n" +
        "        d += sin(uv.y * i + a);\n" +
        "    }\n" +
        "    d += u_time * 0.5;\n" +
        "    vec3 col = vec3(cos(uv * vec2(d, a)) * 0.6 + 0.4, cos(a + d) * 0.5 + 0.5);\n" +
        "    return cos(col * cos(vec3(d, a, 2.5)) * 0.5 + 0.5);\n" +
        "}\n" +
        "\n" +
        "#define size 16.0\n" +
        "\n" +
        "void main() {\n" +
        "    vec2 uv = gl_FragCoord.xy/u_resolution.xy;\n" +
        "    vec2 muv = mod(gl_FragCoord.xy, size) / size;\n" +
        "    vec2 ruv = floor(gl_FragCoord.xy/size)*size/u_resolution.xy;\n" +
        "    vec3 col = heading(uv);\n" +
        "    vec3 rcol = heading(ruv);\n" +
        "\n" +
        "    col *= col;\n" +
        "    rcol *= rcol;\n" +
        "\n" +
        "    float alpha = pow(uv.y, 1.5);\n" +
        "    col = (col * alpha) + (vec3(0.18431372549) * (1.0 - alpha));\n" +
        "\n" +
        "    float ralpha = pow(ruv.y, 1.5);\n" +
        "    rcol = (rcol * ralpha) + (vec3(0.18431372549) * (1.0 - ralpha));\n" +
        "\n" +
        "    float gray = 0.3 * rcol.r + 0.59 * rcol.g + 0.11 * rcol.b;\n" +
        "\n" +
        "    gray /= pow(gray, 0.5);\n" +
        "\n" +
        "    int n =  0;\n" +
        "    // limited character set\n" +
        "    if(gray > 0.1) n = 4096;\n" +
        "    if (gray > 0.25) n = 65600;    // :\n" +
        "    if (gray > 0.5) n = 459200;   // =\n" +
        "    if (gray > 0.55) n = 13177118;\n" +
        "    // if (gray > 0.7) n = 15255086; // o\n" +
        "    if (gray > 0.7) n = 15252014; // 8\n" +
        "    // if (gray > 0.7) n = 22369621; // *\n" +
        "    if (gray > 0.85) n = 11512810; // #\n" +
        "\n" +
        "    // if (gray > 0.0233) n = 4096; // .\n" +
        "    // if (gray > 0.0465) n = 65600; // :\n" +
        "    // if (gray > 0.0698) n = 4329476; // !\n" +
        "    // if (gray > 0.0930) n = 459200; //=\n" +
        "    // if (gray > 0.1163) n = 4591748; //1\n" +
        "    // if (gray > 0.1395) n = 12652620;//3\n" +
        "    // if (gray > 0.1628) n = 14749828; //7\n" +
        "    // if (gray > 0.1860) n = 18393220; //Y\n" +
        "    // if (gray > 0.2093) n = 15239300; // ?\n" +
        "    // if (gray > 0.2326) n = 17318431; // L\n" +
        "    // if (gray > 0.2558) n = 32641156; // T\n" +
        "    // if (gray > 0.2791) n = 18393412;\n" +
        "    // if (gray > 0.3023) n = 18157905;\n" +
        "    // if (gray > 0.3256) n = 17463428;\n" +
        "    // if (gray > 0.3488) n = 14954572;\n" +
        "    // if (gray > 0.3721) n = 13177118;\n" +
        "    // if (gray > 0.3953) n = 6566222;\n" +
        "    // if (gray > 0.4186) n = 16269839;\n" +
        "    // if (gray > 0.4419) n = 18444881;\n" +
        "    // if (gray > 0.4651) n = 18400814;\n" +
        "    // if (gray > 0.4884) n = 33061392;\n" +
        "    // if (gray > 0.5116) n = 15255086;\n" +
        "    // if (gray > 0.5349) n = 32045584;\n" +
        "    // if (gray > 0.5581) n = 18405034;\n" +
        "    // if (gray > 0.5814) n = 15022158;\n" +
        "    // if (gray > 0.6047) n = 15018318;\n" +
        "    // if (gray > 0.6279) n = 16272942;\n" +
        "    // if (gray > 0.6512) n = 18415153;\n" +
        "    // if (gray > 0.6744) n = 32641183;\n" +
        "    // if (gray > 0.6977) n = 32540207;\n" +
        "    // if (gray > 0.7209) n = 18732593;\n" +
        "    // if (gray > 0.7442) n = 18667121;\n" +
        "    // if (gray > 0.7674) n = 16267326;\n" +
        "    // if (gray > 0.7907) n = 32575775;\n" +
        "    // if (gray > 0.8140) n = 15022414;\n" +
        "    // if (gray > 0.8372) n = 15255537;\n" +
        "    // if (gray > 0.8605) n = 32032318;\n" +
        "    // if (gray > 0.8837) n = 32045617;\n" +
        "    // if (gray > 0.9070) n = 33081316;\n" +
        "    // if (gray > 0.9302) n = 32045630;\n" +
        "    // if (gray > 0.9535) n = 33061407;\n" +
        "    // if (gray > 0.9767) n = 11512810;\n" +
        "\n" +
        "    vec2 p = muv * 2.0 - 1.0;\n" +
        "\n" +
        "    float b = character(n, p);\n" +
        "\n" +
        "    if(b == 1.0) {\n" +
        "        fragColor = vec4(col, 1.0);\n" +
        "    } else {\n" +
        "        fragColor = vec4(vec3(0.18431372549), 1.0);\n" +
        "    }\n" +
        "}";
    let vertexSource = "#version 300 es\n" +
        "\n" +
        "// an attribute will receive data from a buffer\n" +
        "in vec4 a_position;\n" +
        "\n" +
        "// all shaders have a main function\n" +
        "void main() {\n" +
        "\n" +
        "    // gl_Position is a special variable a vertex shader\n" +
        "    // is responsible for setting\n" +
        "    gl_Position = a_position;\n" +
        "}";

    if (!gl) {
        console.error('WebGL not supported');
        return;
    }

    let fragment = await createShader(gl, gl.FRAGMENT_SHADER, fragmentSource);
    let vertex = await createShader(gl, gl.VERTEX_SHADER, vertexSource);
    let program = createProgram(gl, vertex, fragment);

    let positionAttributeLocation = gl.getAttribLocation(program, "a_position");
    let positionBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);

    // three 2d points
    let positions = [
        -1.0, -1.0,
        -1.0, 1.0,
        1.0, -1.0,
        -1.0, 1.0,
        1.0, -1.0,
        1.0, 1.0,
    ];
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(positions), gl.STATIC_DRAW);

    let resolutionUniformLocation = gl.getUniformLocation(program, "u_resolution");
    let timeUniformLocation = gl.getUniformLocation(program, "u_time");

    let t = 0.0;

    function draw() {
        resizeCanvasToDisplaySize(canvas);
        gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);

        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);

        gl.useProgram(program);

        gl.enableVertexAttribArray(positionAttributeLocation);
        gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);

        gl.uniform2f(resolutionUniformLocation, gl.canvas.width, gl.canvas.height);
        gl.uniform1f(timeUniformLocation, t);

        gl.vertexAttribPointer(
            positionAttributeLocation, 2, gl.FLOAT, false, 0, 0)

        gl.drawArrays(gl.TRIANGLES, 0, 6);
    }

    setInterval(function() {
        t += 0.05;
        draw();
    }, 50);
}

window.onload = main;






