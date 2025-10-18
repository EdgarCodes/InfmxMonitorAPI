# Getting Started

## Setting up Typescript (Optional)

This application uses Typescript. Installing it locally is **optional** as we will build and run the application in a container.

Check if type script is installed with

```
tsc -v
```

If Typescript is installed you should see the version printed out

```
Version *.*.*
```

If Typescript is not installed install it using npm

```
npm install -g typescript
```

## Setting up credentials

To run the container locally we will need to set up credentials locally in a file named `informix`. This credential will be stored in a simple JSON structure that will look like

```
{
  "password": "<PASSWORD>"
}
```

The password value is stored in Akeyless, and is used by the `Dockerfile.dev` to pass the credentials to the container we are building

## Building the application locally

This repo uses a Dockerfile to build and run the application locally. Check if docker is installed with the following command

```
docker -v
```

If docker is installed you should output simliar to the following

```
Docker version *.*.*, build *****
```

If Docker is not installed, and you are using a Mac you can use the Mac Application Portal to install Rancher Desktop. This will take care of installing Docker Engine. Once docker is avaliable as a command, build the image with the following (make sure your terminal is at the top level directory of the project)

```
docker build . -f Dockerfile.dev -t informixmonitorapi
```

If you are experiencing 403 errors for package installation disconnect from VPN or switch VPNs to `Wec Two Factor VPN` and try building the image again

Note that we are specifying to use the `Dockerfile.dev`, this is so the credentials for connection is included in the application when it is running locally. The credentials for production deployment will be injected via WCNP, for prod deployments the CI/CD pipeline will use the normal `Dockerfile`. Outside of including credentials in the container these container image.

## Running the Container

To run the container and make the API accessible, we will need to expose ports in the container. The Dockerfile exposes the port `8080` as part of the build process. We will need to map the local port `8080` to the container port `8080` by using the `-p` flag as part of the `docker run` command

#### If you are on a Mac that uses an Apple CPU

You will need to specify the target platform to run the container with

```
docker run --platform linux/amd64 -p 8080:8080 informixmonitorapi
```

#### Otherwise

```
docker run -p 8080:8080 informixmonitorapi