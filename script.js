let mainImgSrc = "";
let subImgSrc = "";
let usuario = "";
let cameraStream = null;

const API_URL = "https://nowplace.onrender.com";


// INICIAR CÂMERA
async function iniciarCamera() {

  try {

    cameraStream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: "environment"
      }
    });

    const video = document.getElementById("webcam");

    video.srcObject = cameraStream;

    
    video.style.transform = "none";

  } catch (err) {

    alert("Não foi possível acessar a câmera: " + err.message);

  }
}



function mostrarUsuario() {

  const input = document.getElementById("usuario");
  const texto = document.getElementById("usuario-selecionado");

  input.addEventListener("input", () => {

    if (input.value.trim()) {

      texto.innerText =
        `👤 Publicando como: ${input.value}`;

    } else {

      texto.innerText = "";

    }

  });
}



function checkAccess() {

  renderLockScreen(
    "Digite seu nome de usuário e poste um Now!"
  );

}



function renderLockScreen(message) {

  document.getElementById("feed").innerHTML = `

    <div class="lock-screen">

      <p>
        🔒 <strong>Conteúdo Bloqueado</strong>
      </p>

      <p style="
        margin-top: 8px;
        font-size: 0.85rem;
        color: #aaa;
      ">
        ${message}
      </p>

    </div>

  `;

}



async function startCapture() {

  usuario =
    document.getElementById("usuario").value.trim();

  if (!usuario) {

    alert("Digite seu nome de usuário!");

    return;

  }

  const btn =
    document.getElementById("post-btn");

  btn.disabled = true;

  btn.innerText =
    "Capturando foto do ambiente...";


  try {

    
    const envPhoto =
      await takePicture();



    if (cameraStream) {

      cameraStream
        .getTracks()
        .forEach(track => track.stop());

    }


    
    btn.innerText =
      "Sorria! Capturando Selfie...";


    cameraStream =
      await navigator.mediaDevices.getUserMedia({

        video: {
          facingMode: "user"
        }

      });


    const video =
      document.getElementById("webcam");

    video.srcObject =
      cameraStream;

  
    video.style.transform = "none";


    await new Promise(resolve => {

      video.onloadedmetadata = () => {
        resolve();
      };

    });


    await new Promise(resolve => {
      setTimeout(resolve, 1000);
    });


  
    const userPhoto =
      await takePicture();


    
    if (cameraStream) {

      cameraStream
        .getTracks()
        .forEach(track => track.stop());

    }


   
    cameraStream =
      await navigator.mediaDevices.getUserMedia({

        video: {
          facingMode: "environment"
        }

      });


    video.srcObject =
      cameraStream;

  
    video.style.transform = "none";


    btn.innerText =
      "Buscando sua localização...";


    const location =
      await getLocation();


    btn.innerText =
      "Publicando seu Now...";


    await postNow(
      envPhoto,
      userPhoto,
      location.lat,
      location.lng
    );


  } catch (err) {

    alert(
      "Erro ao acessar câmera/localização: " +
      err.message
    );

  } finally {

    btn.disabled = false;

    btn.innerText =
      "📸 Postar meu Now";

  }

}



function takePicture() {

  return new Promise((resolve) => {

    const video =
      document.getElementById("webcam");

    setTimeout(() => {

      const canvas =
        document.createElement("canvas");

      canvas.width =
        video.videoWidth || 640;

      canvas.height =
        video.videoHeight || 480;

      const ctx =
        canvas.getContext("2d");

    
      ctx.drawImage(
        video,
        0,
        0,
        canvas.width,
        canvas.height
      );

      resolve(
        canvas.toDataURL("image/jpeg")
      );

    }, 500);

  });

}



function getLocation() {

  return new Promise((resolve, reject) => {

    if (!navigator.geolocation) {

      reject(
        new Error(
          "Localização não disponível."
        )
      );

      return;

    }

    navigator.geolocation.getCurrentPosition(

      (pos) => {

        resolve({

          lat: pos.coords.latitude,

          lng: pos.coords.longitude

        });

      },

      () => {

        reject(
          new Error(
            "Não foi possível obter sua localização."
          )
        );

      }

    );

  });

}



async function postNow(
  envPhoto,
  userPhoto,
  lat,
  lng
) {

  const response =
    await fetch(
      `${API_URL}/api/posts`,
      {

        method: "POST",

        headers: {
          "Content-Type": "application/json"
        },

        body: JSON.stringify({

          usuario: usuario,

          fotoAmbiente: envPhoto,

          fotoSelfie: userPhoto,

          lat: lat,

          lng: lng,

          legenda: "Meu Now"

        })

      }
    );


  const data =
    await response.json();


  if (!response.ok) {

    throw new Error(
      data.erro ||
      "Erro ao publicar o Now."
    );

  }


  alert(
    "Now publicado com sucesso!"
  );


  getLocationAndPosts();

}



async function getPosts(lat, lng) {

  const params =
    new URLSearchParams({

      usuario: usuario,

      lat: lat,

      lng: lng,

      raioKm: 5

    });


  const response =
    await fetch(
      `${API_URL}/api/posts?${params.toString()}`
    );


  const data =
    await response.json();


  if (response.status === 403) {

    renderLockScreen(
      data.mensagem
    );

    return;

  }


  if (!response.ok) {

    throw new Error(
      data.erro ||
      "Erro ao buscar posts."
    );

  }


  renderFeed(data);

}


async function getLocationAndPosts() {

  try {

    const location =
      await getLocation();

    await getPosts(
      location.lat,
      location.lng
    );

  } catch (err) {

    renderLockScreen(
      "Não foi possível carregar os Nows próximos."
    );

  }

}



function renderFeed(posts) {

  const feed =
    document.getElementById("feed");


  if (!posts || posts.length === 0) {

    feed.innerHTML = `

      <div class="lock-screen">

        <p>
          📍 <strong>Nenhum Now próximo</strong>
        </p>

        <p style="
          margin-top: 8px;
          font-size: 0.85rem;
          color: #aaa;
        ">
          Não existem posts dentro de 5 km.
        </p>

      </div>

    `;

    return;

  }


  feed.innerHTML = "";


  posts.forEach((post) => {

    feed.innerHTML += `

      <div class="now-card">

        <div class="now-header">

          👤 <strong>
            ${post.usuario}
          </strong>

        </div>

        <div class="now-header">

          📍 <strong>
            ${post.endereco}
          </strong>

        </div>

        <div class="photo-container">

          <img
            class="img-main"
            src="${post.fotoAmbiente}"
          >

          <img
            class="img-sub"
            src="${post.fotoSelfie}"
          >

        </div>

      </div>

    `;

  });

}



document.addEventListener(
  "DOMContentLoaded",
  () => {

    checkAccess();

    mostrarUsuario();

    iniciarCamera();

  }
);
